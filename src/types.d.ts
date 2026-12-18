// Tipos mínimos para módulos remotos importados por URL.
declare module "https://raw.githubusercontent.com/benc-uk/k6-reporter/*" {
  export function htmlReport(data: any, opts?: { title?: string }): string;
}
