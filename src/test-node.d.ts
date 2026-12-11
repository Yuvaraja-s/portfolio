// The few Node APIs that file-checking tests use (the project carries no @types/node).
declare module "node:fs" {
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function statSync(path: string): { size: number; isDirectory(): boolean };
  export function readdirSync(path: string): string[];
}
declare module "node:path" {
  export function join(...parts: string[]): string;
}
declare const process: { cwd(): string };
