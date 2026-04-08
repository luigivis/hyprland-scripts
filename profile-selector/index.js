#!/usr/bin/env node
import inquirer from 'inquirer';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_DIR = path.join(os.homedir(), '.config', 'profile-selector');
const PROFILES_FILE = path.join(CONFIG_DIR, 'profiles.json');

const BASE_PROFILES = {
  personal: {
    name: 'PERSONAL',
    keyfile: path.join(os.homedir(), '.ssh/id_ed25519_personal'),
    color: '\x1b[36m',
  },
  work: {
    name: 'WORK',
    keyfile: path.join(os.homedir(), '.ssh/id_ed25519_work'),
    color: '\x1b[35m',
  },
};

const SSH_DIR = path.join(os.homedir(), '.ssh');
const CONFIG_FILE = path.join(SSH_DIR, 'config');

function loadProfiles() {
  try {
    const data = fs.readFileSync(PROFILES_FILE, 'utf8');
    return { ...BASE_PROFILES, ...JSON.parse(data) };
  } catch {
    return { ...BASE_PROFILES };
  }
}

function saveProfiles(profiles) {
  const custom = {};
  for (const [key, val] of Object.entries(profiles)) {
    if (!BASE_PROFILES[key]) custom[key] = val;
  }
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(custom, null, 2));
}

function getCurrentProfile() {
  try {
    const config = fs.readFileSync(CONFIG_FILE, 'utf8');
    const profiles = loadProfiles();
    for (const [name, profile] of Object.entries(profiles)) {
      if (config.includes(profile.keyfile)) return name;
    }
  } catch {}
  return null;
}

function setGitHubHost(profile) {
  const profiles = loadProfiles();
  const entry = `Host github.com
    HostName github.com
    User git
    IdentityFile ${profiles[profile].keyfile}
    IdentitiesOnly yes`;
  fs.writeFileSync(CONFIG_FILE, entry);
}

async function addProfile() {
  const { name } = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Nombre del perfil:',
      validate: (v) => {
        if (!v.trim()) return 'Nombre requerido';
        if (loadProfiles()[v.trim()]) return 'Ese perfil ya existe';
        return true;
      },
    },
  ]);

  const { keyfile } = await inquirer.prompt([
    {
      type: 'input',
      name: 'keyfile',
      message: 'Ruta de la clave SSH:',
      default: path.join(os.homedir(), '.ssh/id_ed25519_'),
    },
  ]);

  const colors = ['\x1b[31m', '\x1b[32m', '\x1b[33m', '\x1b[34m', '\x1b[35m', '\x1b[36m'];
  const { color } = await inquirer.prompt([
    {
      type: 'list',
      name: 'color',
      message: 'Color:',
      choices: [
        { name: 'Rojo', value: '\x1b[31m' },
        { name: 'Verde', value: '\x1b[32m' },
        { name: 'Amarillo', value: '\x1b[33m' },
        { name: 'Azul', value: '\x1b[34m' },
        { name: 'Magenta', value: '\x1b[35m' },
        { name: 'Cyan', value: '\x1b[36m' },
      ],
    },
  ]);

  const profiles = loadProfiles();
  profiles[name.trim()] = {
    name: name.trim().toUpperCase(),
    keyfile: keyfile.trim(),
    color,
  };
  saveProfiles(profiles);
  console.log(`\n\x1b[32m✓ Perfil ${name.trim()} agregado\x1b[0m\n`);
}

async function configProfile() {
  const profiles = loadProfiles();
  const current = getCurrentProfile() || 'personal';
  
  const { profile } = await inquirer.prompt([
    {
      type: 'list',
      name: 'profile',
      message: 'Qué perfil quieres configurar?',
      choices: Object.keys(profiles).map((k) => ({ name: profiles[k].name, value: k })),
      default: current,
    },
  ]);

  const p = profiles[profile];
  const gitConfig = {
    name: profile,
    email: '',
    signingKey: '',
  };

  if (p.keyfile && fs.existsSync(p.keyfile + '.pub')) {
    gitConfig.signingKey = p.keyfile + '.pub';
  }

  const questions = [];

  questions.push({
    type: 'input',
    name: 'gitUser',
    message: 'Git user.name:',
    default: profile === 'personal' ? 'Luigi Vis' : 'Luigi Vismara',
  });

  questions.push({
    type: 'input',
    name: 'gitEmail',
    message: 'Git user.email:',
    default: profile === 'personal' ? 'luigivis98@gmail.com' : 'luigi.vismara@siprocal.com',
  });

  questions.push({
    type: 'confirm',
    name: 'setGlobal',
    message: 'Aplicar como config global de git?',
    default: true,
  });

  const answers = await inquirer.prompt(questions);

  const gitCmd = (cmd) => {
    const scope = answers.setGlobal ? '--global' : '--local';
    return `git config ${scope} ${cmd}`;
  };

  execSync(gitCmd(`user.name "${answers.gitUser}"`), { stdio: 'ignore' });
  execSync(gitCmd(`user.email "${answers.gitEmail}"`), { stdio: 'ignore' });

  if (gitConfig.signingKey) {
    execSync(gitCmd(`user.signingkey "${gitConfig.signingKey}"`), { stdio: 'ignore' });
    execSync(gitCmd('commit.gpgsign true'), { stdio: 'ignore' });
  }

  console.log(`\n\x1b[32m✓ Config aplicado a ${p.name}\x1b[0m\n`);
  console.log(`  git config --${answers.setGlobal ? 'global' : 'local'} user.name "${answers.gitUser}"`);
  console.log(`  git config --${answers.setGlobal ? 'global' : 'local'} user.email "${answers.gitEmail}"`);
  if (gitConfig.signingKey) {
    console.log(`  git config --${answers.setGlobal ? 'global' : 'local'} user.signingkey "${gitConfig.signingKey}"`);
  }
}

async function main() {
  const args = process.argv.slice(2);

  if (args[0] === '--config') {
    await configProfile();
    return;
  }

  if (args[0] === '--list') {
    const profiles = loadProfiles();
    console.log('\x1b[1mPerfiles disponibles:\x1b[0m');
    for (const [key, val] of Object.entries(profiles)) {
      console.log(`  ${val.color}${key}\x1b[0m → ${val.keyfile}`);
    }
    return;
  }

  if (args[0] === '--get-ssh') {
    const profiles = loadProfiles();
    const current = getCurrentProfile() || 'personal';
    const profile = profiles[current];
    const pubkey = profile.keyfile + '.pub';
    console.log(`\x1b[1mPerfil actual: ${current}\x1b[0m`);
    console.log(`Ruta: \x1b[33m${profile.keyfile}\x1b[0m`);
    try {
      console.log(`\n\x1b[1mClave pública:\x1b[0m\n`);
      console.log(fs.readFileSync(pubkey, 'utf8'));
    } catch {
      console.log(`\x1b[31mNo se pudo leer la clave pública\x1b[0m`);
    }
    return;
  }

  const forceProfile = args[0];
  const profiles = loadProfiles();
  const current = getCurrentProfile();

  let selected = 'personal';

  if (forceProfile && profiles[forceProfile]) {
    selected = forceProfile;
  } else {
    const choices = Object.keys(profiles).map((key) => ({
      name: profiles[key].name,
      value: key,
    }));
    const { profile } = await inquirer.prompt([
      {
        type: 'list',
        name: 'profile',
        message: `\x1b[1mSelecciona perfil de trabajo:\x1b[0m\n\x1b[90m[Current: ${current || 'none'}]\x1b[0m`,
        choices,
        default: 'personal',
      },
    ]);
    selected = profile;
  }

  if (selected === current) {
    console.log(`\x1b[90mYa tienes el perfil ${profiles[selected].name} activo\x1b[0m`);
    return;
  }

  setGitHubHost(selected);
  const color = profiles[selected].color;
  console.log(`\n${color}✓ Perfil ${profiles[selected].name} activado\x1b[0m\n`);
}

main().catch(console.error);
