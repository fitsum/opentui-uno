import { BoxRenderable, TextRenderable, createCliRenderer } from '@opentui/core'

const TITLE = 'OpenTUI Sketch 001'
const ENTER_CONTENT = 'Centered content FFS'
const QUITS = [ 'q', 'escape' ]
const ACTIONS = {
  up: 'up or forward',
  right: 'right',
  down: 'down or back',
  left: 'left',
  space: 'spacebar!'
}

/**
 * Check whether a keypress should exit the app.
 */
const isQuitKey = ( key ) => {
  if ( key.ctrl && key.name === 'c' ) {
    return true
  }
  return !key.ctrl && !key.meta && QUITS.includes( key.name )
}

/**
 * Map an unmodified keypress to display text, or null if unhandled.
 */
const resolveKeyContent = ( key ) => {
  if ( key.ctrl || key.meta ) {
    return null
  }
  if ( key.name === 'return' || key.name === 'enter' ) {
    return ENTER_CONTENT
  }
  if ( Object.hasOwn( ACTIONS, key.name ) ) {
    return `action: ${ ACTIONS[ key.name ] }`
  }
  return null
}

/**
 * Mount the UI and keyboard handlers onto an OpenTUI renderer.
 */
const createApp = ( renderer ) => {
  const box = new BoxRenderable( renderer, {
    width: '100%',
    height: '100%',
    paddingLeft: 1,
    backgroundColor: 'transparent',
    shouldFill: false
  } )

  const text = new TextRenderable( renderer, {
    content: '',
    fg: 'green',
    bg: 'transparent'
  } )

  box.add( text )

  /**
   * Handle terminal keypress events.
   */
  const handleKeyPress = ( key ) => {
    if ( isQuitKey( key ) ) {
      renderer.destroy()
      return
    }

    const nextContent = resolveKeyContent( key )
    if ( nextContent !== null ) {
      text.content = nextContent
    }
  }

  renderer.keyInput.on( 'keypress', handleKeyPress )
  renderer.once( 'destroy', () => {
    renderer.keyInput.off( 'keypress', handleKeyPress )
  } )

  renderer.root.add( box )
  return box
}

/**
 * Start the CLI app and restore the terminal on exit or startup error.
 */
const main = async () => {
  const renderer = await createCliRenderer( {
    backgroundColor: 'transparent',
    exitOnCtrlC: false
  } )

  try {
    renderer.setTerminalTitle( TITLE )
    createApp( renderer )
    await renderer.closed
  } catch ( err ) {
    renderer.destroy()
    await renderer.closed
    throw err
  }
}

if ( import.meta.main ) {
  await main()
}

export { createApp, main }
