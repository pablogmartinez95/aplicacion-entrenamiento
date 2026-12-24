import { Routes } from '@angular/router';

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
  { path: '**', redirectTo: '/tabs/hoy' },
];
