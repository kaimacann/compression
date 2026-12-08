#!/usr/bin/env node
/**
 * scripts/quality-runner.mjs
 * Prepares repository scope and invokes the configured Quality runner.
 */

/*//////////////////////////////////////////////////
IMPORTS
//////////////////////////////////////////////////*/

// API
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, delimiter, dirname, join, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const script = fileURLToPath(import.meta.url);
const root = dirname(dirname(script));
const cwd = resolve(process.cwd());
const packagePath = relative(root, cwd);
if (packagePath.startsWith('..' + sep) || packagePath === '..') throw new Error(`Quality must run inside ${root}`);
const repoPackage = packagePath === '' || packagePath === 'config';
const baseCfg = [join(root, 'quality.json'), join(root, 'config/quality.json')].find(existsSync);
if (!baseCfg) throw new Error(`Missing quality.json in ${root}`);
const args = process.argv.slice(2).filter(arg => arg !== '--');

if (process.env.QUALITY_RUNNER_SCOPE_ONLY === '1') {
	console.log(JSON.stringify({ root, package: packagePath || '.', scope: repoPackage ? 'repository' : 'package', config: baseCfg, args }));
	process.exit(0);
}

const repoName = basename(root);
if (repoName === 'compression') {
	// Homebrew installs LLVM keg-only, so clang-tidy may be present outside the shell PATH.
	const llvmBin = ['/opt/homebrew/opt/llvm/bin', '/usr/local/opt/llvm/bin'].find(bin => existsSync(join(bin, 'clang-tidy')));
	if (llvmBin) process.env.PATH = `${llvmBin}${delimiter}${process.env.PATH ?? ''}`;
}
if ((repoName === 'uni' || repoName === 'standards') && process.env.QUALITY_RUNNER_UV_ACTIVE !== '1') {
	const env = { ...process.env, QUALITY_RUNNER_UV_ACTIVE: '1' };
	if (repoName === 'uni') env.UV_PROJECT_ENVIRONMENT = join(root, 'dist/cache/quality-venv');
	const result = spawnSync('uv', ['run', '--project', repoName === 'uni' ? join(root, 'config') : root, '--locked', '--', process.execPath, script, ...args], { cwd, env, stdio: 'inherit' });
	if (result.error) throw result.error;
	process.exit(result.status ?? 1);
}

const raw = JSON.parse(readFileSync(baseCfg, 'utf8'));
raw.root = root;
raw.configRoot = existsSync(join(root, 'config')) ? join(root, 'config') : root;
const genLinks = [];
const scan = [root];
const pruned = new Set(['.git', 'node_modules', 'dist', 'target', '.venv', 'vendor']);
while (scan.length) {
	const dir = scan.pop();
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isSymbolicLink()) {
			if (raw.extensions?.some(ext => entry.name.endsWith(ext)) && statSync(path, { throwIfNoEntry: false })?.isDirectory()) genLinks.push(relative(root, path));
		} else if (entry.isDirectory() && !pruned.has(entry.name)) scan.push(path);
	}
}
raw.skippedFiles = [...new Set([...(raw.skippedFiles ?? []), ...genLinks])];
/**
 * Keep build and test commands out of the source-only Quality phase.
 *
 * @param {object} entry Configured command to classify.
 *
 * @returns {boolean} Whether the command belongs to the build or test phase.
 */
const isBuildOrTest = entry => {
	return /(^|[^a-z])(build|test)([^a-z]|$)/.test(String(entry.name ?? '').toLowerCase()) || (entry.args ?? []).map(String).some(arg => /^(?:test(?::.*)?|build(?::.*)?|docs:build)$/.test(arg));
};
raw.qualityCommands = (raw.qualityCommands ?? []).filter(entry => !isBuildOrTest(entry));
if (!repoPackage) {
	raw.sourceRoots = [packagePath];
	raw.includeRoots = [];
	raw.lintRoots = [packagePath];
	raw.typecheckRoots = [];
	delete raw.typecheckCommand;
	raw.qualityCommands = [];
	raw.recommendationCommands = [];
	raw.enabledChecks = {
		...raw.enabledChecks,
		type: false,
		knip: false,
		diff: false,
		github: false,
		command: false,
		'documented-commands': false,
	};
}
const cacheRoot = join(root, 'dist/cache/quality-runner');
mkdirSync(cacheRoot, { recursive: true });
const tmpDir = mkdtempSync(join(cacheRoot, 'run-'));
const cfgPath = join(tmpDir, 'quality.json');
writeFileSync(cfgPath, JSON.stringify(raw));
try {
	let modulePath;
	if (repoName === 'standards' && existsSync(join(root, 'packages/hygiene/dist/lib/runner.js'))) modulePath = join(root, 'packages/hygiene/dist/lib/runner.js');
	else {
		for (const manifest of [join(cwd, 'package.json'), join(root, 'package.json'), join(root, 'config/package.json')]) {
			if (!existsSync(manifest)) continue;
			try {
				modulePath = createRequire(manifest).resolve('@terra-symposium/hygiene/cli');
				break;
			} catch (err) {
				if (err.code !== 'MODULE_NOT_FOUND') throw err;
			}
		}
	}
	if (process.env.STANDARDS_QUALITY_RUNNER) modulePath = process.env.STANDARDS_QUALITY_RUNNER;
	if (!modulePath) throw new Error('Install @terra-symposium/hygiene in this repository before running Quality.');
	if (args[0] === 'quality' && !args.includes('--warn') && !args.includes('--fix') && !args.includes('--safe-fix')) args.push('--fix');
	const { runQualityFromCfg } = await import(pathToFileURL(modulePath).href);
	await runQualityFromCfg(cfgPath, args);
} finally {
	rmSync(tmpDir, { recursive: true, force: true });
}
