const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, mocks) {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, console, process, Date,
    require: (name) => name in mocks ? mocks[name] : require(name),
  }, { filename: file });
  return module.exports;
}

(async () => {
  let dbTouched = false;
  const auth = load('src/lib/auth.ts', {
    'next/headers': { cookies: async () => ({ get: () => undefined }) },
    '@/db': { db: { select: () => { dbTouched = true; throw Error('Unexpected query'); } } },
    '@/db/seed': { ensureSeeded: async () => {} },
  });
  const context = await auth.getCurrentAuthContext();
  assert.equal(context.user, null);
  assert.equal(context.isAutoDemo, false);
  assert.equal(dbTouched, false, 'Anonymous visitor must not inherit a seeded user');

  let sessionCreated = false;
  const login = load('src/app/api/auth/login/route.ts', {
    'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
    '@/db': { db: { select: () => { throw Error('Demo must be rejected before querying accounts'); } } },
    '@/db/seed': { ensureSeeded: async () => {} },
    '@/lib/password': { verifyPassword: () => false },
    '@/lib/auth': { createSession: async () => { sessionCreated = true; }, sanitizeUser: x => x },
  });
  const result = await login.POST({ json: async () => ({ demoEmail: 'victim@example.com' }) });
  assert.equal(result.status, 403);
  assert.equal(sessionCreated, false, 'Email alone must never create a session');
  const missingPassword = await login.POST({ json: async () => ({ email: 'victim@example.com' }) });
  assert.equal(missingPassword.status, 400);
  console.log('PASS: anonymous session, demo-login bypass rejection, required password');
})().catch(error => { console.error(error); process.exitCode = 1; });
