import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createTestRenderer } from '@opentui/core/testing'
import { createApp } from '../index.js'

/**
 * Create a headless 80x24 OpenTUI test renderer.
 */
const makeTestRenderer = () => createTestRenderer( {
  width: 80,
  height: 24,
  backgroundColor: 'transparent',
  exitOnCtrlC: false
} )

describe( 'OpenTUI app', () => {
  it( 'renders action and enter keys with green fg, transparent bg, and ignores modified/unbound keys', async () => {
    const setup = await makeTestRenderer()

    try {
      const { renderer, mockInput, renderOnce, captureCharFrame, captureSpans } = setup
      const box = createApp( renderer )
      await renderOnce()

      assert.equal( box.width, 80 )
      assert.equal( box.height, 24 )
      assert.equal( captureCharFrame().trim(), '' )

      mockInput.pressKey( 'z' )
      mockInput.pressArrow( 'up', { ctrl: true } )
      mockInput.pressKey( ' ', { meta: true } )
      mockInput.pressEnter( { meta: true } )
      await renderOnce()
      assert.equal( captureCharFrame().trim(), '' )

      const cases = [
        [ () => mockInput.pressArrow( 'up' ), 'action: up or forward' ],
        [ () => mockInput.pressArrow( 'right' ), 'action: right' ],
        [ () => mockInput.pressArrow( 'down' ), 'action: down or back' ],
        [ () => mockInput.pressArrow( 'left' ), 'action: left' ],
        [ () => mockInput.pressKey( ' ' ), 'action: spacebar!' ],
        [ () => mockInput.pressEnter(), 'Centered content FFS' ]
      ]

      for ( const [ trigger, expected ] of cases ) {
        trigger()
        await renderOnce()
        assert.equal( captureCharFrame().split( '\n' )[ 0 ].startsWith( ` ${ expected }` ), true )
      }

      const spans = captureSpans()
      const textSpan = spans.lines[ 0 ].spans.find( ( span ) => span.text.includes( 'Centered content FFS' ) )
      assert.ok( textSpan )
      assert.deepEqual( textSpan.fg.toInts(), [ 0, 128, 0, 255 ] )
      assert.deepEqual( textSpan.bg.toInts(), [ 0, 0, 0, 0 ] )
    } finally {
      await setup.dispose()
    }
  } )

  it( 'exits cleanly and detaches listeners on q, escape, and Ctrl+C', async () => {
    const triggers = [
      ( mockInput ) => mockInput.pressKey( 'q' ),
      ( mockInput ) => mockInput.pressEscape(),
      ( mockInput ) => mockInput.pressCtrlC()
    ]

    for ( const trigger of triggers ) {
      const setup = await makeTestRenderer()

      try {
        const { renderer, mockInput, renderOnce } = setup
        const before = renderer.keyInput.listenerCount( 'keypress' )

        createApp( renderer )
        await renderOnce()
        assert.equal( renderer.keyInput.listenerCount( 'keypress' ), before + 1 )

        trigger( mockInput )
        await renderer.closed

        assert.equal( renderer.isDestroyed, true )
        assert.equal( renderer.keyInput.listenerCount( 'keypress' ), before )
      } finally {
        await setup.dispose()
      }
    }
  } )
} )
