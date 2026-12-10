import {createRoot} from 'react-dom/client';
import Tourbi from './components/Tourbi';
import './globals.css';

const params=new URLSearchParams(location.search);
createRoot(document.getElementById('root')!).render(
 <Tourbi initialProduct={params.get('product')||''} initialView={params.get('view')==='quote'?'print':'edit'}/>,
);
