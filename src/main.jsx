import { createDOMRenderer } from 'refui/dom'
import { defaults } from 'refui/browser'
import { App } from './App.jsx'
import './styles.css'

const renderer = createDOMRenderer(defaults)

renderer.render(
  document.getElementById('app'),
  App
)
