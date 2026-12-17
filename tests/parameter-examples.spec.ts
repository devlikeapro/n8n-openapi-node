import {N8NPropertiesBuilder} from '../src/N8NPropertiesBuilder';

function partnerIdField(parameter: Record<string, unknown>) {
    const paths = {
        '/partners/{partnerId}/test': {
            get: {
                tags: ['Partner'],
                parameters: [
                    {name: 'partnerId', in: 'path', required: true, schema: {type: 'string'}, ...parameter},
                ],
            },
        },
    };
    return new N8NPropertiesBuilder({paths}).build().find(property => property.name === 'partnerId');
}

test('parameter examples containing n8n expression delimiters are ignored', () => {
    expect(partnerIdField({example: '{{partnerId}}'})?.default).toBe('');
});

test('regular parameter examples are kept as defaults', () => {
    expect(partnerIdField({example: 'partner-123'})?.default).toBe('partner-123');
});
