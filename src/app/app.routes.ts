import { Routes } from '@angular/router';
import { sinSesion, soloRol } from './application/sesion.service';
import { ShellComponent } from './presentation/layout/shell.component';
import { LoginPage } from './presentation/pages/login.page';
import { InicioPage } from './presentation/pages/almacen/inicio.page';
import { ProductosPage } from './presentation/pages/almacen/productos.page';
import { AlertasPage } from './presentation/pages/almacen/alertas.page';
import { NuevoPage } from './presentation/pages/almacen/nuevo.page';
import { AjustesPage } from './presentation/pages/almacen/ajustes.page';
import { HistorialPage } from './presentation/pages/historial.page';
import { VenderPage } from './presentation/pages/ventas/vender.page';

export const routes: Routes = [
  { path: '', component: LoginPage, canActivate: [sinSesion] },
  {
    path: 'almacen',
    component: ShellComponent,
    canActivate: [soloRol('almacen')],
    children: [
      { path: 'inicio', component: InicioPage },
      { path: 'productos', component: ProductosPage },
      { path: 'nuevo', component: NuevoPage },
      { path: 'alertas', component: AlertasPage },
      { path: 'ventas', component: HistorialPage, data: { dueno: true } },
      { path: 'ajustes', component: AjustesPage },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
    ],
  },
  {
    path: 'ventas',
    component: ShellComponent,
    canActivate: [soloRol('ventas')],
    children: [
      { path: 'vender', component: VenderPage },
      { path: 'hoy', component: HistorialPage, data: { dueno: false } },
      { path: '', redirectTo: 'vender', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: '' },
];
