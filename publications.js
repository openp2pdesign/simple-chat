import {Meteor} from 'meteor/meteor'
import {check} from 'meteor/check'
import {Chats} from './collections'
import {SimpleChat} from './config'
import {canReadRoom} from './security'

// The messages of a room. Nothing for a user that canRead (if set) or
// publishChats refuses; both may be async (they are awaited).
Meteor.publish("simpleChats", async function (roomId, limit) {
    check(roomId, String)
    check(limit, Number)
    if (!roomId)
        return
    if (!await canReadRoom(this, roomId)) return []
    if (!await SimpleChat.options.publishChats.call(this, roomId, limit)) return []

    var query = {
        roomId: roomId
    };
    if (!SimpleChat.options.showJoined)
        query.message = {$exists: 1}
    var options = {sort: {date: -1}}
    if (limit)
        options.limit = limit
    return Chats.find(query, options);
});

