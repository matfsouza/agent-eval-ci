import { ConfigError } from "./config.js";

export type Env = Readonly<Record<string, string | undefined>>;

const PLACEHOLDER = /\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

/**
 * Replaces `${NAME}` with the environment variable of that name. Unset or empty
 * variables are an error: sending `Bearer ` with no token fails later and with
 * a far less useful message.
 */
export function interpolateEnv(value: string, env: Env, where: string): string {
  return value.replace(PLACEHOLDER, (_, name: string) => {
    const resolved = env[name];
    if (resolved === undefined || resolved === "") {
      throw new ConfigError(`${where} uses \${${name}} but that environment variable is not set`);
    }
    return resolved;
  });
}

export function requireEnv(env: Env, name: string, purpose: string): string {
  const value = env[name];
  if (value === undefined || value === "") {
    throw new ConfigError(`${purpose} needs the ${name} environment variable`);
  }
  return value;
}
