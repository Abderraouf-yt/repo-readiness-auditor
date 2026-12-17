const ENV_OK = /^\.env\.(example|sample|template)$/i;

export function checkHygiene(files) {
  const findings = [];
  for (const file of files) {
    const base = file.split('/').pop();

    if (/^\.env($|\.)/.test(base) && !ENV_OK.test(base)) {
      findings.push({
        id: 'hygiene.env-committed',
        check: 'hygiene',
        severity: 'error',
        title: `Environment file committed: ${file}`,
        message: `${file} is tracked — .env files hold real credentials and must be gitignored.`,
        path: file,
        remediation: 'Remove it from git (git rm --cached), add .env to .gitignore, rotate anything inside, and ship a .env.example.',
      });
      continue;
    }

    if (/\.(pem|key|p12|pfx|jks|keystore)$/i.test(base) || base === 'id_rsa' || base === 'id_ed25519' || base === '.netrc') {
      findings.push({
        id: 'hygiene.private-key-committed',
        check: 'hygiene',
        severity: 'error',
        title: `Key or credential file committed: ${file}`,
        message: `${file} looks like a private key or credential store.`,
        path: file,
        remediation: 'Rotate the key, remove the file from git history, and add the pattern to .gitignore.',
      });
      continue;
    }

    if (/^(credentials|secrets|service[-_]?account.*)\.json$/i.test(base)) {
      findings.push({
        id: 'hygiene.credentials-committed',
        check: 'hygiene',
        severity: 'error',
        title: `Credential file committed: ${file}`,
        message: `${file} looks like a credentials/service-account JSON.`,
        path: file,
        remediation: 'Rotate the credentials, remove the file, and add it to .gitignore.',
      });
      continue;
    }

    if (/(^|\/)(node_modules|__pycache__|\.venv|venv|\.next|\.turbo|\.pytest_cache)\//.test(file)) {
      findings.push({
        id: 'hygiene.tracked-deps',
        check: 'hygiene',
        severity: 'warning',
        title: `Dependency/build directory is tracked: ${file}`,
        message: `${file} is inside a directory that should never be committed.`,
        path: file,
        remediation: 'git rm -r --cached the directory and add it to .gitignore.',
      });
      continue;
    }

    if (/\.pyc$/.test(base)) {
      findings.push({
        id: 'hygiene.tracked-deps',
        check: 'hygiene',
        severity: 'warning',
        title: `Compiled python file tracked: ${file}`,
        message: `${file} is a .pyc build artifact.`,
        path: file,
        remediation: 'git rm --cached it and add __pycache__/ to .gitignore.',
      });
    } else if (base === '.DS_Store' || base === 'Thumbs.db') {
      findings.push({
        id: 'hygiene.os-junk',
        check: 'hygiene',
        severity: 'info',
        title: `OS junk tracked: ${file}`,
        message: `${file} is a platform artifact.`,
        path: file,
        remediation: 'Remove it and add it to .gitignore.',
      });
    }
  }
  return findings;
}
