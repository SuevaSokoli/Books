// HTTP only. SPEC-API §3.5.
import { Router } from 'express';
import type { Db } from '../db.js';
import { route } from '../errors.js';
import { LoanCreate, LoanReturnQuery, PairParams } from '../schemas.js';
import * as loans from '../services/loans.js';

export function loanRoutes(db: Db): Router {
  const r = Router();

  r.post(
    '/',
    route(async (req, res) => {
      const { loan, created } = await loans.lend(db, LoanCreate.parse(req.body));
      res.status(created ? 201 : 200).json(loan);
    }),
  );

  r.delete(
    '/:bookId/:pupilId',
    route(async (req, res) => {
      const { bookId, pupilId } = PairParams.parse(req.params);
      const { read } = LoanReturnQuery.parse(req.query);
      res.status(200).json(await loans.giveBack(db, bookId, pupilId, read === 'true'));
    }),
  );

  return r;
}
