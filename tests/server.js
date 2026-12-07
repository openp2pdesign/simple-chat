// Server tests of the access options (canRead, publishChats, canPost, requireLogin). Run from the package's folder:
//     TEST_CLIENT=0 meteor test-packages --once --driver-package meteortesting:mocha ./
// They call the publication and the methods directly, with a this like Meteor's (userId, connection).
import {Meteor} from 'meteor/meteor'
import assert from 'assert'
import {SimpleChat} from 'meteor/cesarve:simple-chat/config'
import {Chats, Rooms} from 'meteor/cesarve:simple-chat/collections'

const defaults = Object.assign({}, SimpleChat.options)
const publish = Meteor.server.publish_handlers.simpleChats
const method = name => Meteor.server.method_handlers['SimpleChat.' + name]
const invocation = userId => ({userId, isSimulation: false, unblock() {}, connection: {onClose() {}}})
// What a subscription sends: the messages' texts (a cursor) or nothing ([] or undefined)
const subscribe = async (userId, roomId) => {
    const result = await publish.call({userId, ready() {}}, roomId, 50)
    return result && result.fetchAsync ? (await result.fetchAsync()).map(m => m.message).sort() : []
}
const call = async (userId, name, ...args) => {
    try {
        return {result: await method(name).apply(invocation(userId), args)}
    } catch (error) {
        return {error: error.error}
    }
}

describe('simple-chat access options', function () {
    let secret, open
    beforeEach(async function () {
        await Chats.removeAsync({})
        await Rooms.removeAsync({})
        SimpleChat.configure(Object.assign({}, defaults, {
            showViewed: true,
            showReceived: true,
            onNewMessage() {},
            // Only "reader" can read the room "secret"; everybody the others
            canRead: async (userId, roomId) => roomId !== 'secret' || userId === 'reader',
            requireLogin: true
        }))
        const message = {username: 'reader', sent: true, receivedBy: [], receivedAll: false, viewedBy: [], viewedAll: false, date: new Date()}
        secret = await Chats.insertAsync(Object.assign({roomId: 'secret', message: 'secret 1'}, message))
        open = await Chats.insertAsync(Object.assign({roomId: 'open', message: 'open 1'}, message))
        await Rooms.insertAsync({_id: 'secret', usernames: []})
        await Rooms.insertAsync({_id: 'open', usernames: []})
    })
    after(function () {
        SimpleChat.configure(defaults)
    })

    it('publishes a room only to the users canRead allows (awaited)', async function () {
        assert.deepStrictEqual(await subscribe('reader', 'secret'), ['secret 1'])
        assert.deepStrictEqual(await subscribe('other', 'secret'), [])
        assert.deepStrictEqual(await subscribe(null, 'secret'), [])
        assert.deepStrictEqual(await subscribe('other', 'open'), ['open 1'])
    })

    it('awaits an async publishChats (a Promise of false publishes nothing)', async function () {
        SimpleChat.configure({canRead: null, publishChats: async () => false})
        assert.deepStrictEqual(await subscribe('reader', 'open'), [])
        SimpleChat.configure({publishChats: async () => true})
        assert.deepStrictEqual(await subscribe('reader', 'open'), ['open 1'])
    })

    it('refuses join to users canRead refuses, and records nothing', async function () {
        assert.strictEqual((await call('other', 'join', 'secret', 'other', null, null)).error, 'not-authorized')
        assert.strictEqual((await call(null, 'join', 'secret', 'anon', null, null)).error, 'not-authorized')
        assert.deepStrictEqual((await Rooms.findOneAsync('secret')).usernames, [])
        assert.strictEqual((await call('reader', 'join', 'secret', 'reader', null, null)).error, undefined)
        assert.deepStrictEqual((await Rooms.findOneAsync('secret')).usernames, ['reader'])
    })

    it('refuses messageReceived and messageViewed to users canRead refuses', async function () {
        for (const name of ['messageReceived', 'messageViewed']) {
            assert.strictEqual((await call('other', name, secret, 'other')).error, 'not-authorized', name)
            assert.strictEqual((await call(null, name, secret, 'anon')).error, 'not-authorized', name)
        }
        let doc = await Chats.findOneAsync(secret)
        assert.deepStrictEqual([doc.receivedBy, doc.viewedBy], [[], []])
        for (const name of ['messageReceived', 'messageViewed'])
            assert.strictEqual((await call('reader', name, secret, 'reader')).error, undefined, name)
        doc = await Chats.findOneAsync(secret)
        assert.deepStrictEqual([doc.receivedBy, doc.viewedBy], [['reader'], ['reader']])
        // Another room: allowed
        assert.strictEqual((await call('other', 'messageViewed', open, 'other')).error, undefined)
    })

    it('without canRead, anybody logged in can read, join and mark (as before)', async function () {
        SimpleChat.configure({canRead: null})
        assert.deepStrictEqual(await subscribe('other', 'secret'), ['secret 1'])
        assert.strictEqual((await call('other', 'join', 'secret', 'other', null, null)).error, undefined)
        assert.strictEqual((await call('other', 'messageViewed', secret, 'other')).error, undefined)
    })

    it('canPost still refuses posting (canRead does not replace it)', async function () {
        SimpleChat.configure({canPost: async (userId, roomId) => userId === 'reader'})
        const refused = await call('other', 'newMessage', 'hi', 'open', 'other', null, null, null)
        assert.strictEqual(refused.error, 'not-authorized')
        assert.strictEqual(await Chats.find({roomId: 'open', message: 'hi'}).countAsync(), 0)
        SimpleChat.configure({canPost: null})
    })
})
