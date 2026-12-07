/**
 * Created by cesar on 23/2/16.
 */
import {Meteor} from 'meteor/meteor'
import {check} from 'meteor/check'
import {Chats} from './collections'
import {Rooms} from './collections'
import {SimpleChat} from './config'
import {checkedUser, checkedUsername, checkCanRead} from './security'

// Anybody can call these methods unless the requireLogin or usernameFromUser
// option is set (see config.js); the canRead option, if set, must allow the
// user to read the room (Meteor.Error 'not-authorized' otherwise)
Meteor.methods({
    "SimpleChat.messageReceived": async function (id, username) {

        check(id, String)
        check(username, String)

        this.unblock()
        username = await checkedUsername(this, username)
        if (!SimpleChat.options.showReceived) return false

        const message = await Chats.findOneAsync(id, {fields: {roomId: 1, receivedBy: 1}})
        if (!message)
            throw new Meteor.Error(403, "Message does not exist")
        await checkCanRead(this, message.roomId)
        const room = await Rooms.findOneAsync(message.roomId)
        if (!(message.receivedBy || []).includes(username)) {
            return await Chats.updateAsync(id, {
                $addToSet: {receivedBy: username},
                $set: {receivedAll: room.usernames.length - 2 <= message.receivedBy.length}
            })
        }
        await SimpleChat.options.onReceiveMessage(id, message, room)
        return false
    },
    "SimpleChat.join": async function (roomId, username, avatar, name) {
        check(roomId, String);
        check(username, String);
        check(avatar, Match.Maybe(String));
        check(name, Match.Maybe(String));
        this.unblock()
        const user = await checkedUser(this, username, name, avatar)
        username = user.username
        name = user.name
        avatar = user.avatar
        await checkCanRead(this, roomId)
        if (!SimpleChat.options.showViewed) return false
        const date = new Date()
        if (SimpleChat.options.showJoined) {
            await Chats.insertAsync({
                roomId,
                username,
                name,
                avatar,
                date,
                join: true
            })
        }
        await Rooms.upsertAsync(roomId, {$addToSet: {usernames: username}})
        this.connection.onClose(async function () {
            // Nothing waits for this callback: log its errors like Meteor
            // does for a synchronous one
            try {
                await Chats.insertAsync({
                    roomId,
                    username,
                    name,
                    avatar,
                    date: new Date(),
                    join: false
                })
                await Rooms.updateAsync(roomId, {$pull: {usernames: username}})
                await SimpleChat.options.onLeft(roomId, username, name, date)
            } catch (error) {
                Meteor._debug("Exception in SimpleChat connection onClose callback:", error)
            }
        })
        await SimpleChat.options.onJoin(roomId, username, name, date)
    },
    "SimpleChat.messageViewed": async function (id, username) {
        check(id, String);
        check(username, String);
        this.unblock()
        username = await checkedUsername(this, username)
        if (!SimpleChat.options.showViewed) return false
        const message = await Chats.findOneAsync(id, {fields: {roomId: 1, viewedBy: 1}})
        if (!message)
            throw new Meteor.Error(403, "Message does not exist")
        await checkCanRead(this, message.roomId)
        const room = await Rooms.findOneAsync(message.roomId)
        if (!(message.viewedBy || []).includes(username)) {
            return await Chats.updateAsync(id, {
                $addToSet: {viewedBy: username},
                $set: {viewedAll: room.usernames.length - 2 <= message.viewedBy.length}
            })
        }
        return false
    },
})