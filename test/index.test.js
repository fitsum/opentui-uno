import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createTestRenderer } from '@opentui/core/testing'
import {
  ACTIONS,
  ENTER_CONTENT,
  createApp,
  isQuitKey,
  resolveKeyContent
} from '../index.js'
import { normalizeDimension } from '../utils.js'

describe( 'normalizeDimension', () => {
  it( 'converts numeric strings to numbers and preserves other Yoga dimensions', () => {
    assert.equal( normalizeDimension( '300' ), 300 )
    assert.equal( normalizeDimension( 80 ), 80 )
    assert.equal( normalizeDimension( '100%' ), '100%' )
    assert.equal( normalizeDimension( 'auto' ), 'auto' )
    assert.equal( normalizeDimension( undefined ), undefined )
  } )
} )

describe( 'key resolution', () => {
  it( 'detects quit keys accurately', () => {
    assert.equal( isQuitKey( { name: 'q', ctrl: false, meta: false } ), true )
    assert.equal( isQuitKey( { name: 'escape', ctrl: false, meta: false } ), true )
    assert.equal( isQuitKey( { name: 'c', ctrl: true, meta: false } ), true )

    assert.equal( isQuitKey( { name: 'c', ctrl: false, meta: false } ), false )
    assert.equal( isQuitKey( { name: 'q', ctrl: true, meta: false } ), false )
    assert.equal( isQuitKey( { name: 'up', ctrl: false, meta: false } ), false )
    assert.equal( isQuitKey( null ), false )
    assert.equal( isQuitKey( undefined ), false )
  } )

  it( 'resolves enter and action keys to expected content strings', () => {
    assert.equal( resolveKeyContent( { name: 'return' } ), ENTER_CONTENT )
    assert.equal( resolveKeyContent( { name: 'enter' } ), ENTER_CONTENT )

    for ( const [ keyName, description ] of Object.entries( ACTIONS ) ) {
      assert.equal(
        resolveKeyContent( { name: keyName } ),
        `action: ${ description }`
      )
    }

    assert.equal( resolveKeyContent( { name: 'z' } ), null )
    assert.equal( resolveKeyContent( null ), null )
  } )
} )

describe( 'OpenTUI application integration', () => {
  it( 'renders action and enter updates with green foreground and transparent background at left offset 1', async () => {
    const setup = await createTestRenderer( {
      width: 80,
      height: 24,
      backgroundColor: 'transparent'
    } )

    try {
      const { renderer, mockInput, renderOnce, captureCharFrame, captureSpans } = setup
      createApp( renderer )
      await renderOnce()

      assert.equal( captureCharFrame().trim(), '' )

      mockInput.pressArrow( 'up' )
      await renderOnce()
      assert.equal( captureCharFrame().split( '\n' )[ 0 ].startsWith( ' action: up or forward' ), true )

      const spans = captureSpans()
      const textSpan = spans.lines[ 0 ].spans.find( ( span ) => span.text.includes( 'action: up or forward' ) )
      assert.ok( textSpan )
      assert.deepEqual( textSpan.fg.toInts(), [ 0, 128, 0, 255 ] )
      assert.deepEqual( textSpan.bg.toInts(), [ 0, 0, 0, 0 ] )

      mockInput.pressArrow( 'right' )
      await renderOnce()
      assert.equal( captureCharFrame().split( '\n' )[ 0 ].startsWith( ' action: right' ), true )

      mockInput.pressArrow( 'down' )
      await renderOnce()
      assert.equal( captureCharFrame().split( '\n' )[ 0 ].startsWith( ' action: down or back' ), true )

      mockInput.pressArrow( 'left' )
      await renderOnce()
      assert.equal( captureCharFrame().split( '\n' )[ 0 ].startsWith( ' action: left' ), true )

      mockInput.pressKey( ' ' )
      await renderOnce()
      assert.equal( captureCharFrame().split( '\n' )[ 0 ].startsWith( ' action: spacebar!' ), true )

      mockInput.pressEnter()
      await renderOnce()
      assert.equal( captureCharFrame().split( '\n' )[ 0 ].startsWith( ` ${ ENTER_CONTENT }` ), true )
    } finally {
      await setup.dispose()
    }
  } )

  it( 'exits cleanly on q, escape, and Ctrl+C and removes keypress listeners', async () => {
    const triggers = [
      ( mockInput ) => mockInput.pressKey( 'q' ),
      ( mockInput ) => mockInput.pressEscape(),
      ( mockInput ) => mockInput.pressCtrlC()
    ]

    for ( const trigger of triggers ) {
      const setup = await createTestRenderer( {
        width: 80,
        height: 24,
        backgroundColor: 'transparent',
        exitOnCtrlC: true
      } )

      const { renderer, mockInput, renderOnce } = setup
      const initialListeners = renderer.keyInput.listenerCount( 'keypress' )

      createApp( renderer )
      await renderOnce()
      assert.equal( renderer.keyInput.listenerCount( 'keypress' ), initialListeners + 1 )

      trigger( mockInput )
      await renderer.closed

      assert.equal( renderer.isDestroyed, true )
      assert.equal( renderer.keyInput.listenerCount( 'keypress' ), initialListeners )
    }
  } )
} )
