import {OpenAPIV3} from 'openapi-types';
import {N8NINodeProperties} from '../src/n8n/SchemaToINodeProperties';

function body(media: OpenAPIV3.MediaTypeObject): OpenAPIV3.RequestBodyObject {
    return {content: {'application/json': media}};
}

test('named examples fill the contact fields of a referenced schema for this request only', () => {
    const schema = {$ref: '#/components/schemas/UpsertRequest'};
    const generator = new N8NINodeProperties({
        components: {schemas: {UpsertRequest: {
            type: 'object',
            properties: {
                credentialName: {type: 'string', example: 'schema credential'},
                contact: {type: 'object'},
                appendNote: {type: 'string', default: 'schema note'},
            },
        }}},
    });
    const contact = {displayName: 'John Doe', address: {street: 'Main Street 123'}};
    const fields = generator.fromRequestBody(body({
        schema,
        examples: {
            'Create a new contact': {value: {credentialName: 'my-carddav-server', contact}},
            'Another contact': {value: {credentialName: 'other'}},
        },
    }));
    expect(fields.map(({name, type, default: value}) => [name, type, value])).toEqual([
        ['credentialName', 'string', 'my-carddav-server'],
        ['contact', 'json', JSON.stringify(contact, null, 2)],
        ['appendNote', 'string', 'schema note'],
    ]);
    const otherFields = generator.fromRequestBody(body({schema}));
    expect(otherFields[0].default).toBe('schema credential');
});

test('direct media examples preserve empty and falsy values and literal property names', () => {
    const generator = new N8NINodeProperties({});
    const fields = generator.fromRequestBody(body({
        schema: {type: 'object', properties: {
            active: {type: 'boolean', default: true},
            count: {type: 'integer', default: 10},
            'display.name': {type: 'string', enum: ['name', '']},
            tags: {type: 'array', items: {type: 'string'}},
        }},
        example: {active: false, count: 0, 'display.name': '', tags: []},
    }));
    expect(fields.map(field => field.default)).toEqual([false, 0, '', '[]']);
});

test('array bodies use the first available inline value or local example reference', () => {
    const generator = new N8NINodeProperties({
        components: {examples: {Names: {value: ['Ada', 'Lin']}, Other: {value: ['wrong file']}}},
    });
    const fields = generator.fromRequestBody(body({
        schema: {type: 'array', items: {type: 'string'}},
        examples: {
            remote: {externalValue: 'https://example.com/example.json'},
            unresolved: {$ref: '#/components/examples/Missing'},
            externalRef: {$ref: 'other.json#/components/examples/Other'},
            local: {$ref: '#/components/examples/Names'},
            later: {value: []},
        },
    }));
    expect(fields).toHaveLength(1);
    expect(fields[0]).toMatchObject({
        name: 'body', type: 'json', default: JSON.stringify(['Ada', 'Lin'], null, 2),
        routing: {request: {body: '={{ JSON.parse($value) }}'}},
    });
});
