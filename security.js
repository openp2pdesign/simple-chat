import {Meteor} from 'meteor/meteor'
import {SimpleChat} from './config'

// Server: the username to use for a method call, after the checks of the
// requireLogin and usernameFromUser options (the one sent by the client when
// neither is set). `invocation` is the method's `this`.
export const checkedUsername = async function (invocation, username) {
    const options = SimpleChat.options
    if ((options.requireLogin || options.usernameFromUser) && !invocation.userId)
        throw new Meteor.Error('not-authorized', 'You must be logged in.')
    if (!options.usernameFromUser)
        return username
    const user = await Meteor.users.findOneAsync(invocation.userId, {fields: {username: 1}})
    if (!user || !user.username)
        throw new Meteor.Error('not-authorized', 'You must be logged in.')
    return user.username
}

// Server: throws unless the canPost option (if set) lets this user post in
// this room
export const checkCanPost = async function (invocation, roomId) {
    const canPost = SimpleChat.options.canPost
    if (canPost && !await canPost.call(invocation, invocation.userId, roomId))
        throw new Meteor.Error('not-authorized', 'You cannot post in this room.')
}
