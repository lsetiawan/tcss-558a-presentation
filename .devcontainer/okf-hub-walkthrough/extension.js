const vscode = require("vscode");

const WALKTHROUGH_ID = "lsetiawan.okf-hub-walkthrough#okfHubGetStarted";
// Rotate the suffix when an update should re-show the walkthrough once.
const SHOWN_KEY = "okfHubWalkthroughShown.v1";

async function openMcpConfig() {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    void vscode.window.showErrorMessage(
      "No workspace folder open, so .mcp.json can't be located.",
    );
    return;
  }
  const config = vscode.Uri.joinPath(folders[0].uri, ".mcp.json");
  try {
    await vscode.workspace.fs.stat(config);
  } catch {
    void vscode.window.showWarningMessage(
      ".mcp.json doesn't exist yet. Set the OKF_HUB_URL and OKF_HUB_TOKEN Codespaces secrets and restart the Codespace, then run the hub check.",
    );
    return;
  }
  await vscode.window.showTextDocument(config);
}

async function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "okf-hub-walkthrough.openMcpConfig",
      openMcpConfig,
    ),
  );

  // Open the walkthrough automatically the first time this Codespace loads
  // with the extension active; after that it stays reachable from
  // Help > Welcome without reopening on every launch.
  if (context.globalState.get(SHOWN_KEY)) {
    return;
  }
  await context.globalState.update(SHOWN_KEY, true);

  await vscode.commands.executeCommand(
    "workbench.action.openWalkthrough",
    WALKTHROUGH_ID,
    false,
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
