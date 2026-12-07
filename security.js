import {Meteor} from 'meteor/meteor'
import {SimpleChat} from './config'

// Server: the username, display name and avatar to use for a method call,
// after the checks of the requireLogin, usernameFromUser, nameFromUser and
// avatarFromUser options (the ones sent by the client when none is set).
// `invocation` is the method's `this`.
export const checkedUser = async function (invocation, username, name, avatar) {
    const options = SimpleChat.options
    const fromUser = options.usernameFromUser || options.nameFromUser || options.avatarFromUser
    if ((options.requireLogin || fromUser) && !invocation.userId)
        throw new Meteor.Error('not-authorized', 'You must be logged in.')
    if (!fromUser)
        return {username, name, avatar}
    const user = await Meteor.users.findOneAsync(invocation.userId, {fields: {username: 1, profile: 1, emails: 1}})
    if (!user)
        throw new Meteor.Error('not-authorized', 'You must be logged in.')
    if (options.usernameFromUser) {
        if (!user.username)
            throw new Meteor.Error('not-authorized', 'You must be logged in.')
        username = user.username
    }
    if (options.nameFromUser)
        name = await options.nameFromUser(user)
    if (options.avatarFromUser)
        avatar = await options.avatarFromUser(user)
    return {username, name, avatar}
}

// Server: the username only (joins, receipts, views)
export const checkedUsername = async function (invocation, username) {
    return (await checkedUser(invocation, username)).username
}

// Server: whether the canRead option (if set) lets this user read this room
export const canReadRoom = async function (context, roomId) {
    const canRead = SimpleChat.options.canRead
    return !canRead || !!await canRead.call(context, context.userId, roomId)
}

// Server: throws unless the canRead option (if set) lets this user read this
// room (join it, mark its messages as received or viewed)
export const checkCanRead = async function (invocation, roomId) {
    if (!await canReadRoom(invocation, roomId))
        throw new Meteor.Error('not-authorized', 'You cannot read this room.')
}

// Server: throws unless the canPost option (if set) lets this user post in
// this room
export const checkCanPost = async function (invocation, roomId) {
    const canPost = SimpleChat.options.canPost
    if (canPost && !await canPost.call(invocation, invocation.userId, roomId))
        throw new Meteor.Error('not-authorized', 'You cannot post in this room.')
}
