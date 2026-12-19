const express = require('express');
const controller = require('../controllers/applicationController');
const ApiError = require('../utils/ApiError');
const { isObjectId } = require('../validators/applicationValidator');

const router = express.Router();

// Runs for every route containing :id, so a malformed id is a clean 400
// instead of a Mongoose CastError deeper in the stack.
router.param('id', (req, res, next, id) => {
  if (!isObjectId(id)) return next(new ApiError(400, 'Invalid application id'));
  next();
});

router.get('/stats', controller.stats); // must be declared before '/:id'

router.route('/').get(controller.list).post(controller.create);

router.route('/:id').get(controller.getOne).patch(controller.update).delete(controller.remove);

module.exports = router;
