import neostandard from 'neostandard'

const config = [
  ...neostandard(),
  {
    rules: {
      '@stylistic/array-bracket-spacing': [ 'error', 'always' ],
      '@stylistic/computed-property-spacing': [ 'error', 'always', { enforceForClassMembers: true } ],
      '@stylistic/object-curly-spacing': [ 'error', 'always' ],
      '@stylistic/space-in-parens': [ 'error', 'always' ],
      '@stylistic/template-curly-spacing': [ 'error', 'always' ]
    }
  }
]

export default config
