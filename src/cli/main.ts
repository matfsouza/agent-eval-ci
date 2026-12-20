import { ConfigError } from "../config.js";
import { packageVersion } from "../version.js";
import { HELP, parseCommand, UsageError } from "./args.js";
import { EXIT, type Io, runCommand } from "./run.js";

export async function main(argv: string[], io: Io): Promise<number> {
  try {
    const command = parseCommand(argv);
    if (command.kind === "help") {
      io.stdout(HELP);
      return EXIT.ok;
    }
    if (command.kind === "version") {
      io.stdout(`${packageVersion()}\n`);
      return EXIT.ok;
    }
    return await runCommand(command.args, io);
  } catch (error) {
    if (error instanceof UsageError) {
      io.stderr(`agent-eval-ci: ${error.message}\n\n${HELP}`);
      return EXIT.usage;
    }
    if (error instanceof ConfigError) {
      io.stderr(`agent-eval-ci: ${error.message}\n`);
      return EXIT.usage;
    }
    io.stderr(`agent-eval-ci: unexpected error\n${(error as Error).stack ?? String(error)}\n`);
    return EXIT.usage;
  }
}
