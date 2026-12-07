/**
 * Created by cesar on 25/2/16.
 */
export const SimpleChat = {
    options:  {
        texts: {
            loadMore: 'Load More',
            placeholder: 'Type message ...',
            button: 'send',
            join: 'joined the',
            left: 'left',
            room: 'room at'

        },
        limit: 50,
        beep: false,
        showViewed: false,
        showReceived: false,
        showJoined: false,
        publishChats: function (roomId, limi) {
            return true
        },
        allow: function (message, roomId, username, avatar, name) {
            return true
        },
        // Server only, may be async: whether this user can post in this
        // room. Called before the message is saved; false (or a Promise of
        // false) refuses it with Meteor.Error('not-authorized').
        // null: anybody allowed by `allow` can post.
        canPost: null,
        // Server only, may be async: whether this user can read this room:
        // receive its messages (simpleChats), join it, and mark its messages
        // as received or viewed. false (or a Promise of false) gives an
        // empty subscription and refuses the methods with
        // Meteor.Error('not-authorized'). null: anybody can.
        canRead: null,
        // Server: join, messageReceived, messageViewed and newMessage need a
        // logged-in user
        requireLogin: false,
        // Server: the username of messages, joins, receipts and views is the
        // logged-in user's (Meteor.users), not the one sent by the client
        usernameFromUser: false,
        // Server, may be async: function (user) returning the display name of
        // the logged-in user's messages and joins (user: the Meteor.users
        // document, with username and profile), instead of the one sent by
        // the client. null: the client's.
        nameFromUser: null,
        // Server, may be async: function (user) returning the avatar URL of
        // the logged-in user's messages and joins (user: the Meteor.users
        // document, with username, profile and emails), instead of the one
        // sent by the client. null: the client's.
        avatarFromUser: null,
        onNewMessage: function (msg) {
            console.log(msg)
        },
        onReceiveMessage: function () {

        },
        onJoin: function (roomId, username, name,date) {
            //server
        },
        onLeft: function (roomId, username, name,date) {
            //server
        },
        height: '300px',
        inputTemplate: 'SimpleChatInput',
        loadMoreTemplate: 'LoadMore',
    },
    configure: function (options) {
        this.options = this.options || {};
        Object.assign(this.options, options);
        return this;
    }
}

