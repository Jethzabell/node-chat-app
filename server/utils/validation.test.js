const assert = require('node:assert/strict');
const { describe, it, beforeEach } = require('node:test');

const {isRealString} = require('./validation');

describe('isRealString', () => {
  it('should reject non-string values', () => {
    var res = isRealString(98);
    assert.equal(res, false);
  });

  it('should reject string with only spaces', () => {
    var res = isRealString('    ');
    assert.equal(res, false);
  });

  it('should allow string with non-space characters', () => {
    var res = isRealString('D');
    assert.equal(res, true);
  });
});
