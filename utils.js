import { BoxRenderable, TextRenderable, createCliRenderer } from '@opentui/core'

/**
 * Normalize a layout dimension for OpenTUI/Yoga.
 * Converts numeric strings (e.g. `'300'`) to numbers while preserving numbers,
 * percentage strings (e.g. `'100%'`), and `'auto'`.
 *
 * @param {number | string | undefined} value Dimension value.
 * @returns {number | string | undefined} Normalized Yoga-compatible dimension.
 */
const normalizeDimension = ( value ) => {
  if ( typeof value === 'string' && /^\d+$/.test( value ) ) {
    return Number( value )
  }
  return value
}

/**
 * Create and initialize an OpenTUI CLI renderer.
 *
 * @param {object} [options={}] Renderer options.
 * @param {string} [options.title] Optional terminal window title.
 * @returns {Promise<import('@opentui/core').CliRenderer>} Initialized renderer.
 */
const makeScreen = async ( options = {} ) => {
  const { title, ...rendererOptions } = options
  const renderer = await createCliRenderer( {
    backgroundColor: 'transparent',
    exitOnCtrlC: true,
    ...rendererOptions
  } )

  if ( title ) {
    renderer.setTerminalTitle( title )
  }

  return renderer
}

/**
 * Create a positioned OpenTUI box container with a child text renderable.
 *
 * @param {import('@opentui/core').CliRenderer} renderer Active OpenTUI renderer.
 * @param {number | string} width Container width.
 * @param {number | string} height Container height.
 * @param {{ fg?: string, bg?: string }} [style={}] Foreground and background colors.
 * @param {string} [content=''] Initial text content.
 * @returns {{
 *   box: import('@opentui/core').BoxRenderable,
 *   text: import('@opentui/core').TextRenderable,
 *   setContent: (nextContent: string) => void
 * }} Container handle exposing the box, text renderable, and content updater.
 */
const makeContainer = ( renderer, width, height, style = {}, content = '' ) => {
  const bg = style.bg ?? 'transparent'

  const box = new BoxRenderable( renderer, {
    position: 'absolute',
    top: 0,
    left: 1,
    width: normalizeDimension( width ),
    height: normalizeDimension( height ),
    backgroundColor: bg,
    shouldFill: bg !== 'transparent'
  } )

  const text = new TextRenderable( renderer, {
    content,
    fg: style.fg,
    bg
  } )

  box.add( text )

  /**
   * Update container text content and schedule a render pass.
   *
   * @param {string} nextContent New text content to display.
   * @returns {void}
   */
  const setContent = ( nextContent ) => {
    text.content = nextContent
    renderer.requestRender()
  }

  return { box, text, setContent }
}

export { makeContainer, makeScreen, normalizeDimension }
