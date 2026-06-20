
// src/components/ErrorBoundary.jsx
import React from 'react';
export default class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(e) { return { error: e }; }
  render() {
    if (this.state.error) return (
      <div style={{padding:40,textAlign:'center'}}>
        <p>Something went wrong. <button onClick={()=>this.setState({error:null})}>Try again</button></p>
      </div>
    );
    return this.props.children;
  }
}
