const assert = require('node:assert/strict');
const { describe, it, beforeEach } = require('node:test');

const {Users} = require('./users');

describe('Users', () => {
  var users;

  beforeEach(() => {
    users = new Users();
    users.users = [{
      id: '1',
      name: 'Mike',
      room: 'Node Course'
    }, {
      id: '2',
      name: 'Jen',
      room: 'React Course'
    }, {
      id: '3',
      name: 'Julie',
      room: 'Node Course'
    }];
  });

  it('should add new user', () => {
    var users = new Users();
    var user = {
      id: '123',
      name: 'Andrew',
      room: 'The Office Fans'
    };
    var resUser = users.addUser(user.id, user.name, user.room);

    assert.deepEqual(users.users, [user]);
  });

  it('should remove a user', () => {
    var userId = '1';
    var user = users.removeUser(userId);

    assert.equal(user.id, userId);
    assert.equal(users.users.length, 2);
  });

  it('should not remove user', () => {
    var userId = '99';
    var user = users.removeUser(userId);

    assert.ok(user == null);
    assert.equal(users.users.length, 3);
  });

  it('should find user', () => {
    var userId = '2';
    var user = users.getUser(userId);

    assert.equal(user.id, userId);
  });

  it('should not find user', () => {
    var userId = '99';
    var user = users.getUser(userId);

    assert.ok(user == null);
  });

  it('should return names for node course', () => {
    var userList = users.getUserList('Node Course');

    assert.deepEqual(userList, ['Mike', 'Julie']);
  });

  it('should return names for react course', () => {
    var userList = users.getUserList('React Course');

    assert.deepEqual(userList, ['Jen']);
  });
});
