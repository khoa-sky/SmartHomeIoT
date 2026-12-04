// Run only after the isolated Compose fixture and both .NET test projects pass.
// No real MQTT broker or device is contacted. All command requests stay local.
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const cp = require('node:child_process');
const { once } = require('node:events');

const root = path.resolve(__dirname, '..');
const evidence = path.join(root, 'docs/progress/evidence/integration-2026-12-04');
const connection = process.env.SMARTHOME_POSTGRES_TEST_CONNECTION;
if (!connection || !/(?:^|;)Host=127\.0\.0\.1(?:;|$)/i.test(connection) ||
    !/(?:^|;)Database=smarthome_repository_tests(?:;|$)/i.test(connection)) {
  throw new Error('Set SMARTHOME_POSTGRES_TEST_CONNECTION to the guarded local test database.');
}

const lifecycle = { target: 'real local API + PostgreSQL, disconnected loopback MQTT', events: [] };
let app;
let output;
let baseUrl;

async function start(label) {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  baseUrl = `http://127.0.0.1:${port}`;
  output = fs.createWriteStream(path.join(evidence, `api-host-${label}.log`));
  app = cp.spawn('dotnet', ['2-backend-csharp/SmartHome.Api/bin/Debug/net10.0/SmartHome.Api.dll'], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      ASPNETCORE_URLS: baseUrl,
      ASPNETCORE_ENVIRONMENT: 'Development',
      Storage__Provider: 'Postgres',
      ConnectionStrings__SmartHome: connection,
      MqttSettings__Host: '127.0.0.1',
      MqttSettings__Port: '1',
      MqttSettings__TelemetryTopic: 'smarthome/integration-20261204/telemetry',
      MqttSettings__CommandTopic: 'smarthome/integration-20261204/command'
    }
  });
  app.stdout.pipe(output, { end: false });
  app.stderr.pipe(output, { end: false });
  app.on('error', error => { lifecycle.events.push({ error: error.message }); });
  for (let i = 0; i < 120; i++) {
    if (app.exitCode !== null) throw new Error(`API exited before ready; inspect api-host-${label}.log`);
    try {
      const response = await fetch(baseUrl, { signal: AbortSignal.timeout(1000) });
      if (response.ok && (await response.json()).status === 'RUNNING') {
        lifecycle.events.push({ label, pid: app.pid, baseUrl, ready: true });
        console.log(`Local API ready (${label}) at ${baseUrl}; MQTT=127.0.0.1:1`);
        return;
      }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error(`API readiness timed out; inspect api-host-${label}.log`);
}

async function stop() {
  if (app && app.exitCode === null) {
    const done = once(app, 'exit');
    app.kill();
    await done;
  }
  if (output) await new Promise(resolve => output.end(resolve));
  app = null;
  output = null;
}

async function run(label, extra = []) {
  const args = ['collection', 'run', 'postman/collections/integration-smoke',
    '--env-var', `base_url=${baseUrl}`, '--env-var', 'isolatedIntegration=true',
    '--no-report-events', ...extra];
  const log = fs.openSync(path.join(evidence, `postman-${label}.log`), 'w');
  const command = cp.spawn('postman', args, { cwd: root, windowsHide: true, stdio: ['ignore', log, log] });
  let code;
  try {
    command.on('error', error => console.error(error.message));
    [code] = await once(command, 'exit');
  } finally { fs.closeSync(log); }
  fs.writeFileSync(path.join(evidence, `postman-${label}.exitcode.txt`), `${code}\n`);
  lifecycle.events.push({ label: `postman-${label}`, command: ['postman', ...args], exitCode: code });
  console.log(`Postman ${label} exit ${code}`);
  if (code !== 0) throw new Error(`Postman ${label} failed; inspect its saved log/report`);
}

(async () => {
  try {
    await start('before-restart');
    await run('full');
    const response = await fetch(`${baseUrl}/api/analytics/logs?category=DIEU_KHIEN&limit=100`);
    if (!response.ok) throw new Error('Could not capture command ID for restart regression');
    const event = (await response.json()).find(x => x.message.includes('[LIGHT = ON]'));
    if (!event) throw new Error('No LIGHT log was committed to the test database');
    lifecycle.events.push({ captureBeforeRestart: { id: event.id, category: event.category } });
    await stop();
    await start('after-restart');
    await run('persistence', ['-i', 'Verify persisted command log', '--env-var', `expected_log_id=${event.id}`]);
    await run('offline-after-restart', ['-i', 'Status']);
    lifecycle.result = 'passed';
  } catch (error) {
    lifecycle.result = 'failed';
    lifecycle.error = error.message;
    process.exitCode = 1;
    console.error(error.message);
  } finally {
    await stop();
    fs.writeFileSync(path.join(evidence, 'api-lifecycle.json'), JSON.stringify(lifecycle, null, 2) + '\n');
  }
})();
