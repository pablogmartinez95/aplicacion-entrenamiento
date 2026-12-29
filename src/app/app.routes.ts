import { Routes } from '@angular/router';
import type { EditorPlan } from './features/plan/editor-plan';

const editorPlan = () => import('./features/plan/editor-plan').then((m) => m.EditorPlan);
/** Con cambios sin guardar, el editor pregunta antes de salir. */
const salirDelEditor = [(editor: EditorPlan) => editor.puedeSalir()];

export const routes: Routes = [
  {
    path: 'tabs',
    loadComponent: () => import('./features/tabs/tabs').then((m) => m.Tabs),
    children: [
      { path: 'hoy', loadComponent: () => import('./features/hoy/hoy').then((m) => m.Hoy) },
      { path: 'plan', loadComponent: () => import('./features/plan/plan').then((m) => m.Plan) },
      {
        path: 'ejercicios',
        loadComponent: () => import('./features/ejercicios/ejercicios').then((m) => m.Ejercicios),
      },
      {
        path: 'progreso',
        loadComponent: () => import('./features/progreso/progreso').then((m) => m.Progreso),
      },
      { path: '', redirectTo: '/tabs/hoy', pathMatch: 'full' },
    ],
  },
  {
    path: 'ajustes',
    loadComponent: () => import('./features/ajustes/ajustes').then((m) => m.Ajustes),
  },
  {
    path: 'sesion/:id',
    loadComponent: () => import('./features/sesion/sesion').then((m) => m.PantallaSesion),
  },
  {
    path: 'sesion/:id/resumen',
    loadComponent: () => import('./features/sesion/resumen-sesion').then((m) => m.ResumenDeSesion),
  },
  {
    path: 'ejercicio/:id',
    loadComponent: () =>
      import('./features/ejercicios/detalle-ejercicio').then((m) => m.DetalleEjercicio),
  },
  { path: 'plan/nuevo', loadComponent: editorPlan, canDeactivate: salirDelEditor },
  {
    path: 'plan/importar',
    loadComponent: () => import('./features/plan/importar-plan').then((m) => m.ImportarPlan),
  },
  { path: 'plan/:id/editar', loadComponent: editorPlan, canDeactivate: salirDelEditor },
  {
    path: 'plan/:id',
    loadComponent: () => import('./features/plan/detalle-plan').then((m) => m.DetallePlan),
  },
  { path: '**', redirectTo: '/tabs/hoy' },
];
