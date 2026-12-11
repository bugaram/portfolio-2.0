import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import App from './App';
import { welcomeConsole } from './lib/console';
import './frame.css';
import './theme.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
welcomeConsole();
