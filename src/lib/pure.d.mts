export type Json = Record<string, any>;

export function canonical(value: unknown): string;
export function sha(text: string): Promise<string>;
export function address(value: unknown): string;
export function sameAddress(a: unknown, b: unknown): boolean;
export function approvalRows(project: Json): Json[];

export const FORBIDDEN_PROVIDER_METHODS: string[];
export function guardProvider(provider: unknown): any;

export const ID_PREFIXES: Readonly<{
  project: string;
  contribution: string;
  round: string;
  challenge: string;
  consent: string;
}>;
export function isValidProjectId(value: unknown): boolean;
