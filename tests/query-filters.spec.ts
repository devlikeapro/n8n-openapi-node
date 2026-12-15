import {NodeHelpers} from 'n8n-workflow';
import pino from 'pino';
import {N8NPropertiesBuilder} from '../src';

function build(queryFilters?: boolean | string[]) {
    const doc = {
        components: {parameters: {
            limit: {in: 'query', name: 'limit', schema: {type: 'integer'}},
        }},
        paths: {
            '/items/{id}': {
                get: {
                    tags: ['items'],
                    operationId: 'list',
                    parameters: [
                        {in: 'path', name: 'id', required: true, schema: {type: 'string'}},
                        {in: 'query', name: 'region', required: true, schema: {type: 'string'}},
                        {in: 'header', name: 'language', schema: {type: 'string'}},
                        {$ref: '#/components/parameters/limit'},
                        {in: 'query', name: 'show.hidden', schema: {type: 'boolean'}},
                    ],
                },
                delete: {
                    tags: ['items'],
                    operationId: 'remove',
                    parameters: [{in: 'path', name: 'id', required: true, schema: {type: 'string'}}],
                },
            },
        },
    };
    const config = {queryFilters, logger: pino({enabled: false})};
    return new N8NPropertiesBuilder(doc, config).build();
}

test('optional filters stay unset until selected and preserve zero and false', () => {
    const fields = build(true);
    const filters = fields.find(field => field.type === 'collection');
    expect(filters).toMatchObject({
        displayName: 'Filters',
        name: 'filters',
        default: {},
        displayOptions: {show: {resource: ['Items'], operation: ['List']}},
        options: [
            {name: 'limit', type: 'number', routing: {send: {type: 'query', property: 'limit'}}},
            {name: 'show-hidden', routing: {send: {type: 'query', property: 'show.hidden'}}},
        ],
    });
    const selection = {resource: 'Items', operation: 'List', id: 'abc', region: 'eu'};
    const values = (filters?: Record<string, number | boolean>) =>
        NodeHelpers.getNodeParameters(fields, {...selection, filters}, true, false, {typeVersion: 1});
    expect(values()).toEqual({...selection, language: '', filters: {}});
    expect(values({limit: 0})?.filters).toEqual({limit: 0});
    expect(values({'show-hidden': false})?.filters).toEqual({'show-hidden': false});
    expect(fields.filter(field => field.type === 'collection')).toHaveLength(1);
});

test('an allowlist uses OpenAPI names and leaves required fields at the top level', () => {
    const fields = build(['show.hidden', 'region']);
    expect(fields.find(field => field.type === 'collection')?.options).toMatchObject([
        {name: 'show-hidden'},
    ]);
    expect(fields.map(field => field.name)).toEqual(expect.arrayContaining(['region', 'limit']));
});

test('query parameters remain flat by default and when no filters match', () => {
    const fields = build();
    expect(fields.find(field => field.name === 'limit')?.default).toBe(0);
    expect(build(['missing'])).toEqual(fields);
});

test('a body field named filters is kept separate from the query collection', () => {
    const operation = {
        operationId: 'search',
        parameters: [{in: 'query', name: 'limit', schema: {type: 'integer'}}],
        requestBody: {content: {'application/json': {schema: {
            type: 'object',
            properties: {filters: {type: 'string'}},
        }}}},
    };
    const config = {queryFilters: true, logger: pino({enabled: false})};
    const fields = new N8NPropertiesBuilder({paths: {'/search': {post: operation}}}, config).build();
    expect(fields.filter(field => field.name === 'filters')).toMatchObject([
        {routing: {send: {type: 'body', property: 'filters'}}},
    ]);
    expect(fields.find(field => field.type === 'collection')).toMatchObject({
        name: 'queryFilters',
        options: [{name: 'limit'}],
    });
});
