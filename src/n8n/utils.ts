export function parameterFieldName(name: string): string {
    return encodeURIComponent(name.replace(/\./g, "-"));
}

/**
 * /api/entities/{entity} => /api/entities/{{$parameter["entity"]}}
 */
export function replacePathVarsToParameter(uri: string): string {
    return uri.replace(/{([^}]*)}/g, (_, name: string) => `{{$parameter["${parameterFieldName(name)}"]}}`);
}
