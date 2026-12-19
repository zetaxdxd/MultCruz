import { ApplicationConfig, inject, isDevMode, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { InventarioRepository } from './core/ports/inventario.repository';
import { Autenticador } from './core/ports/autenticador';
import { SupabaseInventarioRepository } from './infrastructure/supabase/supabase-inventario.repository';
import { SupabaseAutenticador } from './infrastructure/supabase/supabase-autenticador';
import { LocalInventarioRepository } from './infrastructure/local/local-inventario.repository';
import { LocalAutenticador } from './infrastructure/local/local-autenticador';
import { SesionService } from './application/sesion.service';

/** Con URL de Supabase → datos compartidos en Postgres. Sin URL → modo prueba en este celular. */
const enLaNube = !!environment.supabase.url;

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // Hash (#/) para que funcione en cualquier hosting estático gratis sin configurar nada.
    provideRouter(routes, withHashLocation()),
    enLaNube
      ? [
          { provide: InventarioRepository, useClass: SupabaseInventarioRepository },
          { provide: Autenticador, useClass: SupabaseAutenticador },
        ]
      : [
          { provide: InventarioRepository, useClass: LocalInventarioRepository },
          { provide: Autenticador, useClass: LocalAutenticador },
        ],
    // Antes de mostrar pantallas: recuperar la sesión guardada y los datos.
    provideAppInitializer(() => inject(SesionService).restaurar()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
