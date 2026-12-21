const assert = require('node:assert/strict');
const { describe, it, beforeEach } = require('node:test');

var {generateMessage, generateLocationMessage} = require('./message');

describe('generateMessage', () => {
  it('should generate correct message object', () => {
    var from = 'Jen';
    var text = 'Some message';
    var message = generateMessage(from, text);

    assert.equal(typeof message.createdAt, 'number');
    assert.deepEqual([message.from, message.text], [from, text]);
  });
});

describe('generateLocationMessage', () => {
  it('should generate correct location object', () => {
    var from = 'Deb';
    var latitude = 15;
    var longitude = 19;
    var url = 'https://www.google.com/maps?q=15,19';
    var message = generateLocationMessage(from, latitude, longitude);

    assert.equal(typeof message.createdAt, 'number');
    assert.deepEqual([message.from, message.url], [from, url]);
  });
});
