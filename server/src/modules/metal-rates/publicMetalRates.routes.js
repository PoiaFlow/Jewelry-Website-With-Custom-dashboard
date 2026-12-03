import { Router } from 'express';
import { getPublicMetalRates } from './metalRates.controller.js';

export const publicMetalRateRoutes = Router();
publicMetalRateRoutes.get('/', getPublicMetalRates);
