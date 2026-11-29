import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const FLAGSMITH_URL = 'http://localhost:8000/api/v1';

async function fsFetch(path, token, options = {}) {
  const res = await fetch(`${FLAGSMITH_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Token ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`Flagsmith HTTP ${res.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
  }
  return data;
}

function getToken(req) {
  const raw = req.headers['authorization'] || req.headers['x-flagsmith-token'] || '';
  return raw.replace(/^(Token|Api-Key)\s+/i, '').trim();
}

// 1. Health / Connection Check
app.get('/api/health', async (req, res) => {
  try {
    const token = getToken(req);
    await fsFetch('/projects/', token);
    res.json({ ok: true });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// 2. Get Projects
app.get('/api/projects', async (req, res) => {
  try {
    const token = getToken(req);
    const projects = await fsFetch('/projects/', token);
    const list = Array.isArray(projects) ? projects : projects?.results || [];

    const mapped = await Promise.all(
      list.map(async (p) => {
        const featuresData = await fsFetch(`/projects/${p.id}/features/`, token).catch(() => ({ results: [] }));
        const features = Array.isArray(featuresData) ? featuresData : featuresData?.results || [];
        return {
          id: p.id,
          name: p.name,
          description: `Organisation #${p.organisation} · Flagsmith Project`,
          environments: ['development', 'production'],
          flagCount: features.length,
        };
      })
    );

    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Get Flags with Development & Production states
app.get('/api/flags', async (req, res) => {
  try {
    const token = getToken(req);
    const projects = await fsFetch('/projects/', token);
    const projectList = Array.isArray(projects) ? projects : projects?.results || [];
    const allFlags = [];

    for (const p of projectList) {
      const [featuresData, envsData] = await Promise.all([
        fsFetch(`/projects/${p.id}/features/`, token),
        fsFetch(`/environments/?project=${p.id}`, token),
      ]);

      const features = Array.isArray(featuresData) ? featuresData : featuresData?.results || [];
      const envs = Array.isArray(envsData) ? envsData : envsData?.results || [];

      const devEnv = envs.find((e) => e.name.toLowerCase().includes('dev')) || envs[0];
      const prodEnv = envs.find((e) => e.name.toLowerCase().includes('prod')) || envs[1] || envs[0];

      const [devStatesData, prodStatesData] = await Promise.all([
        devEnv ? fsFetch(`/environments/${devEnv.api_key}/featurestates/`, token) : { results: [] },
        prodEnv ? fsFetch(`/environments/${prodEnv.api_key}/featurestates/`, token) : { results: [] },
      ]);

      const devStates = Array.isArray(devStatesData) ? devStatesData : devStatesData?.results || [];
      const prodStates = Array.isArray(prodStatesData) ? prodStatesData : prodStatesData?.results || [];

      for (const f of features) {
        const devState = devStates.find((s) => s.feature === f.id);
        const prodState = prodStates.find((s) => s.feature === f.id);
        allFlags.push({
          id: f.name,
          description: f.description || 'Managed via Kouravas Control Center',
          projectId: p.id,
          states: {
            development: Boolean(devState?.enabled),
            production: Boolean(prodState?.enabled),
          },
          createdAt: f.created_date || new Date().toISOString(),
          updatedAt: devState?.updated_at || f.created_date || new Date().toISOString(),
        });
      }
    }

    res.json(allFlags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Toggle Flag live in Flagsmith
app.put('/api/flags/:flagId/toggle', async (req, res) => {
  try {
    const token = getToken(req);
    const { flagId } = req.params;
    const { environment, enabled } = req.body;

    const projects = await fsFetch('/projects/', token);
    const projectList = Array.isArray(projects) ? projects : projects?.results || [];

    for (const p of projectList) {
      const featuresData = await fsFetch(`/projects/${p.id}/features/`, token);
      const features = Array.isArray(featuresData) ? featuresData : featuresData?.results || [];
      const feature = features.find((f) => f.name === flagId);
      if (!feature) continue;

      const envsData = await fsFetch(`/environments/?project=${p.id}`, token);
      const envs = Array.isArray(envsData) ? envsData : envsData?.results || [];
      const targetEnv =
        environment === 'production'
          ? envs.find((e) => e.name.toLowerCase().includes('prod')) || envs[1] || envs[0]
          : envs.find((e) => e.name.toLowerCase().includes('dev')) || envs[0];

      const statesData = await fsFetch(`/environments/${targetEnv.api_key}/featurestates/`, token);
      const states = Array.isArray(statesData) ? statesData : statesData?.results || [];
      const stateObj = states.find((s) => s.feature === feature.id);

      if (stateObj) {
        await fsFetch(`/environments/${targetEnv.api_key}/featurestates/${stateObj.id}/`, token, {
          method: 'PATCH',
          body: JSON.stringify({ enabled: Boolean(enabled) }),
        });
      }

      return res.json({
        id: feature.name,
        description: feature.description || '',
        projectId: p.id,
        states: {
          development: environment === 'development' ? Boolean(enabled) : false,
          production: environment === 'production' ? Boolean(enabled) : false,
        },
        createdAt: feature.created_date || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    res.status(404).json({ error: `Flag "${flagId}" not found in Flagsmith` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Create New Flag live in Flagsmith
app.post('/api/flags', async (req, res) => {
  try {
    const token = getToken(req);
    const { id, description, projectId, env, enabled } = req.body;

    const projects = await fsFetch('/projects/', token);
    const projectList = Array.isArray(projects) ? projects : projects?.results || [];
    const targetProject = projectList.find((p) => p.id === projectId) || projectList[0];

    const created = await fsFetch(`/projects/${targetProject.id}/features/`, token, {
      method: 'POST',
      body: JSON.stringify({
        name: id,
        description: description || '',
        default_enabled: Boolean(enabled),
      }),
    });

    res.json({
      id: created.name,
      description: created.description || '',
      projectId: targetProject.id,
      states: {
        development: env === 'development' ? Boolean(enabled) : false,
        production: env === 'production' ? Boolean(enabled) : false,
      },
      createdAt: created.created_date || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Get Audit History from Flagsmith
app.get('/api/audit', async (req, res) => {
  try {
    const token = getToken(req);
    const auditData = await fsFetch('/audit/', token).catch(() => ({ results: [] }));
    const logs = Array.isArray(auditData) ? auditData : auditData?.results || [];

    const mapped = logs.slice(0, 20).map((item, idx) => ({
      id: String(item.id || idx),
      actor: item.author?.email || 'kourava.admin',
      action: item.log?.toLowerCase().includes('created') ? 'created' : 'toggled',
      flagId: item.related_object_uuid || 'feature_flag',
      env: item.environment?.name?.toLowerCase().includes('prod') ? 'production' : 'development',
      detail: item.log || 'Updated flag state in Flagsmith',
      at: item.created_date || new Date().toISOString(),
    }));

    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(5000, () => {
  console.log('Kouravas Flagsmith Adapter running on http://localhost:5000/api');
});