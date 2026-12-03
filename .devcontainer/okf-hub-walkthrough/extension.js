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
      '.mcp.json doesn\'t exist yet. Run the "Enter the presentation code" step (pixi run hub-login) first.',
    );
    return;
  }
  await vscode.window.showTextDocument(config);
}

// Read the nth (1-based) ```text block from a walkthrough step's markdown, so
// the prompts live only in media/*.md and the links just point at them.
async function readPrompt(extensionUri, file, index) {
  const uri = vscode.Uri.joinPath(extensionUri, "media", file);
  const markdown = new TextDecoder().decode(
    await vscode.workspace.fs.readFile(uri),
  );
  const blocks = [...markdown.matchAll(/```text\n([\s\S]*?)\n```/g)];
  const block = blocks[index - 1];
  if (!block) {
    throw new Error(`No prompt ${index} in ${file}.`);
  }
  return block[1];
}

function promptCommand(extensionUri, action) {
  return async (file, index) => {
    try {
      await action(await readPrompt(extensionUri, file, index));
    } catch (err) {
      void vscode.window.showErrorMessage(
        `Couldn't load the prompt: ${err.message}`,
      );
    }
  };
}

async function activate(context) {
  const { extensionUri } = context;
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "okf-hub-walkthrough.openMcpConfig",
      openMcpConfig,
    ),
    vscode.commands.registerCommand(
      "okf-hub-walkthrough.copyPrompt",
      promptCommand(extensionUri, async (prompt) => {
        await vscode.env.clipboard.writeText(prompt);
        void vscode.window.showInformationMessage(
          "Prompt copied. Paste it into Copilot Chat.",
        );
      }),
    ),
    // Opens Copilot Chat with the prompt typed in but not sent, so attendees
    // can fill in placeholders such as <your-github-handle> first.
    vscode.commands.registerCommand(
      "okf-hub-walkthrough.sendPrompt",
      promptCommand(extensionUri, (prompt) =>
        vscode.commands.executeCommand("workbench.action.chat.open", {
          query: prompt,
          isPartialQuery: true,
        }),
      ),
    ),
  );

  // Open the walkthrough automatically the first time this Codespace loads
  // with the extension active; after that it stays reachable from
  // Help > Welcome without reopening on every launch.
  if (context.globalState.get(SHOWN_KEY)) {
    return;
  }
  await context.globalState.update(SHOWN_KEY, true);

  // Start attendees on a clean window: close the editors, side bar, panel,
  // and secondary side bar (where Copilot Chat opens) so only the walkthrough
  // shows. Step 2 reopens Chat. A failed close shouldn't block the walkthrough.
  for (const command of [
    "workbench.action.closeAllGroups",
    "workbench.action.closeSidebar",
    "workbench.action.closePanel",
    "workbench.action.closeAuxiliaryBar",
  ]) {
    try {
      await vscode.commands.executeCommand(command);
    } catch {
      // Ignore: the command may not exist in this VS Code version.
    }
  }

  await vscode.commands.executeCommand(
    "workbench.action.openWalkthrough",
    WALKTHROUGH_ID,
    false,
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
