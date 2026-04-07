import { Component } from 'react'

export default class RootErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#0a0a0a',
            color: '#f87171',
            padding: '2rem',
            fontFamily: 'ui-monospace, monospace',
            fontSize: '14px',
            whiteSpace: 'pre-wrap',
          }}
        >
          <h1 style={{ color: '#fff', marginBottom: '1rem' }}>Something went wrong</h1>
          <p style={{ color: '#94a3b8', marginBottom: '1rem' }}>
            The app hit a runtime error. Check the browser console (F12) for details.
          </p>
          <code>{this.state.error?.message || String(this.state.error)}</code>
        </div>
      )
    }
    return this.props.children
  }
}
