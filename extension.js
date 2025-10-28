const vscode = require('vscode');

let statusBarItem;
let enabled = true;
let interval;

function getJulianDate(date = new Date()) {
  const time = date.getTime();
  const tzoffset = date.getTimezoneOffset();
  return time / 86400000 - tzoffset / 1440 + 2440587.5;
}

function getLunarAgePercent(date = new Date()) {
  let value = (getJulianDate(date) - 2451550.1) / 29.530588853;
  value -= Math.floor(value);
  if (value < 0) value += 1;
  return value;
}

function getLunarPhase(date = new Date()) {
  const age = getLunarAgePercent(date) * 29.530588853;
  if (age < 1.84566) return { phase: 'New Moon', emoji: '🌑' };
  if (age < 5.53699) return { phase: 'Waxing Crescent', emoji: '🌒' };
  if (age < 9.22831) return { phase: 'First Quarter', emoji: '🌓' };
  if (age < 12.91963) return { phase: 'Waxing Gibbous', emoji: '🌔' };
  if (age < 16.61096) return { phase: 'Full Moon', emoji: '🌕' };
  if (age < 20.30228) return { phase: 'Waning Gibbous', emoji: '🌖' };
  if (age < 23.99361) return { phase: 'Last Quarter', emoji: '🌗' };
  if (age < 27.68493) return { phase: 'Waning Crescent', emoji: '🌘' };
  return { phase: 'New Moon', emoji: '🌑' };
}

function updateStatusBar() {
  if (!enabled) {
    if (statusBarItem) statusBarItem.hide();
    return;
  }

  const { phase, emoji } = getLunarPhase();

  if (!statusBarItem) {
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'moon-phase-status.toggle';
  }

  statusBarItem.text = `${emoji} ${phase}`;
  statusBarItem.tooltip = `Moon Phase: ${phase} (as of ${new Date().toLocaleDateString()})`;
  statusBarItem.show();
}

function activate(context) {
  const config = vscode.workspace.getConfiguration('moonPhaseStatus');
  enabled = config.get('enabled', true);

  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = 'moon-phase-status.toggle';
  context.subscriptions.push(statusBarItem);

  updateStatusBar();

  context.subscriptions.push(
    vscode.commands.registerCommand('moon-phase-status.toggle', async () => {
      enabled = !enabled;
      await vscode.workspace.getConfiguration('moonPhaseStatus').update('enabled', enabled, true);
      updateStatusBar();
      vscode.window.showInformationMessage(`Moon Phase: ${enabled ? 'Enabled' : 'Disabled'}`);
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration('moonPhaseStatus')) {
        const fresh = vscode.workspace.getConfiguration('moonPhaseStatus');
        enabled = fresh.get('enabled', true);
        updateStatusBar();
      }
    })
  );

  interval = setInterval(updateStatusBar, 24 * 60 * 60 * 1000);
  context.subscriptions.push({ dispose: () => clearInterval(interval) });
}

function deactivate() {
  if (statusBarItem) statusBarItem.dispose();
  if (interval) clearInterval(interval);
}

module.exports = { activate, deactivate };