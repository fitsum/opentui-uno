import { makeScreen, makeContainer } from './utils.js'

const TITLE = 'OpenTUI Sketch 001'
const ENTER_CONTENT = 'Centered content FFS'
const QUITS = Object.freeze( [ 'q', 'escape' ] )
const ACTIONS = Object.freeze( {
  up: 'up or forward',
  right: 'right',
  down: 'down or back',
  left: 'left',
  space: 'spacebar!'
} )

/**
 * Determine whether a key event should exit the application.
 *
 * @param {import('@opentui/core').KeyEvent | null | undefined} key Parsed key event.
 * @returns {boolean} True if the key triggers application exit.
 */
const isQuitKey = ( key ) => {
  if ( !key ) {
    return false
  }
  if ( key.ctrl && key.name === 'c' ) {
    return true
  }
  return !key.ctrl && !key.meta && QUITS.includes( key.name )
}

/**
 * Resolve the display content for a key event, or null if unhandled.
 *
 * @param {import('@opentui/core').KeyEvent | null | undefined} key Parsed key event.
 * @returns {string | null} Content string to render, or null when unbound.
 */
const resolveKeyContent = ( key ) => {
  if ( !key ) {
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
 * Mount the OpenTUI application onto an initialized renderer.
 *
 * @param {import('@opentui/core').CliRenderer} renderer Active OpenTUI renderer.
 * @param {object} [options={}] Application display options.
 * @param {number | string} [options.width=300] Container width.
 * @param {number | string} [options.height=300] Container height.
 * @param {{ fg?: string, bg?: string }} [options.style] Container foreground/background style.
 * @param {string} [options.content=''] Initial container content.
 * @returns {{
 *   renderer: import('@opentui/core').CliRenderer,
 *   container: ReturnType<typeof makeContainer>,
 *   destroy: () => void
 * }} Mounted application handle.
 */
const createApp = ( renderer, options = {} ) => {
  const {
    width = 300,
    height = 300,
    style = { fg: 'green', bg: 'transparent' },
    content = ''
  } = options

  const container = makeContainer( renderer, width, height, style, content )

  /**
   * Handle terminal keypress events.
   *
   * @param {import('@opentui/core').KeyEvent} key Parsed key event.
   * @returns {void}
   */
  const handleKeyPress = ( key ) => {
    if ( isQuitKey( key ) ) {
      renderer.destroy()
      return
    }

    const nextContent = resolveKeyContent( key )
    if ( nextContent !== null ) {
      container.setContent( nextContent )
    }
  }

  renderer.keyInput.on( 'keypress', handleKeyPress )
  renderer.once( 'destroy', () => {
    renderer.keyInput.off( 'keypress', handleKeyPress )
  } )

  renderer.root.add( container.box )
  renderer.requestRender()

  /**
   * Cleanly tear down the renderer if it is still active.
   *
   * @returns {void}
   */
  const destroy = () => {
    if ( !renderer.isDestroyed ) {
      renderer.destroy()
    }
  }

  return { renderer, container, destroy }
}

/**
 * Start the interactive CLI application and wait until the renderer closes.
 *
 * @param {object} [options={}] Renderer and application options.
 * @returns {Promise<ReturnType<typeof createApp>>} Mounted application handle after shutdown.
 */
const main = async ( options = {} ) => {
  const renderer = await makeScreen( { title: TITLE, ...options } )
  const app = createApp( renderer, options )
  await renderer.closed
  return app
}

if ( import.meta.main ) {
  await main()
}

export {
  ACTIONS,
  ENTER_CONTENT,
  QUITS,
  TITLE,
  createApp,
  isQuitKey,
  main,
  resolveKeyContent
}
