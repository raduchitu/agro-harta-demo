/** Romanian only. To add English, create locale.en.ts files and register them here. */
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import boundaryEditing from '@/features/boundary-editing/locale.ro';
import clients from '@/features/clients/locale.ro';
import dashboard from '@/features/dashboard/locale.ro';
import insurance from '@/features/insurance/locale.ro';
import mapExplorer from '@/features/map-explorer/locale.ro';
import parcelDetails from '@/features/parcel-details/locale.ro';
import shpImport from '@/features/shp-import/locale.ro';
import common from '@/lib/locale.ro';
import app from './locale.ro';

const ro = {
  common,
  app,
  boundaryEditing,
  clients,
  dashboard,
  insurance,
  mapExplorer,
  parcelDetails,
  shpImport,
};

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: typeof ro;
  }
}

void i18next.use(initReactI18next).init({
  lng: 'ro',
  resources: { ro },
  defaultNS: 'common',
  // React already escapes text.
  interpolation: { escapeValue: false },
});
