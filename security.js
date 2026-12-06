import {Meteor} from 'meteor/meteor'
import {SimpleChat} from './config'

// Server: the username and display name to use for a method call, after the
// checks of the requireLogin, usernameFromUser and nameFromUser options (the
// ones sent by the client when none is set). `invocation` is the method's
// `this`.
export const checkedUser = async function (invocation, username, name) {
    const options = SimpleChat.options
    const fromUser = options.usernameFromUser || options.nameFromUser
    if ((options.requireLogin || fromUser) && !invocation.userId)
        throw new Meteor.Error('not-authorized', 'You must be logged in.')
    if (!fromUser)
        return {username, name}
    const user = await Meteor.users.findOneAsync(invocation.userId, {fields: {username: 1, profile: 1}})
    if (!user)
        throw new Meteor.Error('not-authorized', 'You must be logged in.')
    if (options.usernameFromUser) {
        if (!user.username)
            throw new Meteor.Error('not-authorized', 'You must be logged in.')
        username = user.username
    }
    if (options.nameFromUser)
        name = await options.nameFromUser(user)
    return {username, name}
}

// Server: the username only (joins, receipts, views)
export const checkedUsername = async function (invocation, username) {
    return (await checkedUser(invocation, username)).username
}

// Server: throws unless the canPost option (if set) lets this user post in
// this room
export const checkCanPost = async function (invocation, roomId) {
    const canPost = SimpleChat.options.canPost
    if (canPost && !await canPost.call(invocation, invocation.userId, roomId))
        throw new Meteor.Error('not-authorized', 'You cannot post in this room.')
}
