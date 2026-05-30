import { body, param, query } from 'express-validator';
import { sanitize } from '../utils/sanitize.js';

function trimmed(val) {
  return sanitize(val).trim();
}

export const validateGroup = [
  body('name')
    .trim().customSanitizer(trimmed)
    .isLength({ min: 3 }).withMessage('Le nom doit contenir au moins 3 caractères')
    .bail(),
  body('contribution_amount')
    .trim().customSanitizer(trimmed)
    .isInt({ min: 1 }).withMessage('Le montant doit être un entier positif')
    .bail(),
  body('frequency')
    .trim().toLowerCase()
    .isIn(['weekly', 'monthly']).withMessage('La fréquence doit être weekly ou monthly')
    .bail(),
  body('start_date')
    .trim().notEmpty().withMessage('La date de début est requise')
    .bail(),
  body('order_mode')
    .optional({ values: 'null' })
    .trim()
    .isIn(['manual', 'random']).withMessage("L'ordre doit être manual ou random")
];

export const validateMember = [
  body('group_id')
    .optional({ values: 'null' })
    .trim().customSanitizer(trimmed)
    .isInt({ min: 1 }).withMessage('group_id est requis')
    .bail(),
  body('full_name')
    .trim().customSanitizer(trimmed)
    .isLength({ min: 2 }).withMessage('Le nom doit contenir au moins 2 caractères')
    .bail(),
  body('phone')
    .trim().customSanitizer(trimmed)
    .matches(/^\+228\d{8}$/).withMessage('Le téléphone doit être au format +228XXXXXXXX')
    .bail(),
  body('id_type')
    .optional({ values: 'null' })
    .trim().customSanitizer(trimmed),
  body('id_number')
    .optional({ values: 'null' })
    .trim().customSanitizer(trimmed),
  body('status')
    .optional({ values: 'null' })
    .trim()
    .isIn(['active', 'suspended', 'pending_kyc']).withMessage('Statut invalide')
];

export const validateMemberPatch = [
  param('id')
    .isInt({ min: 1 }).withMessage('ID membre invalide'),
  body('full_name')
    .optional({ values: 'null' })
    .trim().customSanitizer(trimmed)
    .isLength({ min: 2 }).withMessage('Le nom doit contenir au moins 2 caractères')
    .bail(),
  body('phone')
    .optional({ values: 'null' })
    .trim().customSanitizer(trimmed)
    .matches(/^\+228\d{8}$/).withMessage('Le téléphone doit être au format +228XXXXXXXX')
    .bail(),
  body('id_type')
    .optional({ values: 'null' })
    .trim().customSanitizer(trimmed),
  body('id_number')
    .optional({ values: 'null' })
    .trim().customSanitizer(trimmed),
  body('status')
    .optional({ values: 'null' })
    .trim()
    .isIn(['active', 'suspended', 'pending_kyc']).withMessage('Statut invalide')
];

export const validateCycleCreate = [
  body('group_id')
    .trim().customSanitizer(trimmed)
    .isInt({ min: 1 }).withMessage('group_id est requis')
];

export const validateContributionIds = [
  param('id')
    .isInt({ min: 1 }).withMessage('ID contribution invalide')
];

export const validatePaymentInitiate = [
  body('contribution_id')
    .trim().customSanitizer(trimmed)
    .isInt({ min: 1 }).withMessage('contribution_id est requis'),
  body('provider')
    .trim().notEmpty().withMessage('provider est requis')
];
