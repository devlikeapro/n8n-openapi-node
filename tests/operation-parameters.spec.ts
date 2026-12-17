import {N8NPropertiesBuilder} from '../src/N8NPropertiesBuilder';

test('fields use the selected operation value when operationId is omitted', () => {
    const paths = {
        '/a': {
            post: {
                tags: ['Files'],
                requestBody: {
                    content: {
                        'application/json': {
                            schema: {type: 'object', properties: {n: {type: 'string'}}},
                        },
                    },
                },
            },
        },
    };
    const [, operation, ...fields] = new N8NPropertiesBuilder({paths}).build();

    expect(operation.options?.[0]).toMatchObject({name: 'POST /a', value: 'POST -a'});
    expect(fields.map(field => field.name)).toEqual(['operation', 'n']);
    for (const field of fields) {
        expect(field.displayOptions?.show?.operation).toEqual(['POST -a']);
    }
});

test('path-item parameters and URL placeholders use the generated field names', () => {
    const user = {name: 'user-id', in: 'path', required: true, schema: {type: 'string'}};
    const file = {name: 'file.name', in: 'path', required: true, schema: {type: 'string'}};
    const paths = {
        '/users/{user-id}/files/{file.name}': {
            parameters: [{$ref: '#/components/parameters/User'}, file],
            get: {
                tags: ['Files'],
                parameters: [{...file, description: 'Requested filename'}],
            },
        },
    };
    const doc = {paths, components: {parameters: {User: user}}};
    const [, operation, , ...fields] = new N8NPropertiesBuilder(doc).build();

    expect(fields.map(field => field.name)).toEqual(['user-id', 'file-name']);
    expect(fields[1].description).toBe('Requested filename');
    expect(operation.options?.[0]).toMatchObject({
        routing: {request: {url: '=/users/{{$parameter["user-id"]}}/files/{{$parameter["file-name"]}}'}},
    });
});

test('cookie parameters do not drop the operation', () => {
    const paths = {
        '/files': {
            parameters: [
                {name: 'session', in: 'cookie', schema: {type: 'string'}},
                {name: 'limit', in: 'query', schema: {type: 'number'}},
            ],
            get: {tags: ['Files']},
        },
    };
    const [, operation, , ...fields] = new N8NPropertiesBuilder({paths}).build();

    expect(operation.options?.[0]).toMatchObject({name: 'GET /files'});
    expect(fields.map(field => field.name)).toEqual(['limit']);
});
