# Simple Chat window: the starter point to build your own chat, in seconds

## Features

- Very simple api chat window
- Multiple chat in the same view
- auto scroll on new message
- load more button
- optional beep on new message

## Demo 

### Working demo
[http://simpleschat.herokuapp.com/]()

### Demo source

[https://github.com/cesarve77/demo-simple-chat]()

## Installation

`$ meteor add cesarve:simple-chat`

## Usage

Just paste the template 

```
{{>SimpleChatWindow roomId=<roomId> username=<username> name=<name> avatar=<avatar> limit=<limit> showViewed=<showViewed>  showJoined=<showJoined> publishChats=<publishChats> allow=<allow> custom=<custom>}}
```

Where

- `<roomId>`: required, plain string or function return a unique id for each room
- `<username>`: required, plain string or function return a string with unique user id or user name or any unique identifier
- `<name>`: optional, plain string or function return a string with display name *[default: the `username` value]*
- `<avatar>`: optional, plain string or function return a string avatar image source 
- `<limit>`: optional number for limiting the last *n* messages for subscription, *[default: 50]*
- `<beep>`: optional boolean emit sound on new message *[default: false]*
- `<showViewed>`: optional boolean for showing or not when the messages are viewed (like WhatsApp) *[default: false (this feature can use a lot of server resource)]*
- `<showReceived>`: optional boolean for showing or not when the messages are received (like whatsapp) *[default: false (this feature can use a lot of server resource)]*
- `<showJoined>`: optional boolean for showing message when some user join to a room *[default: false]*
- `<publishChats>`: optional function return true for allow publish message, or false to deny this function receive as arguments (`roomId`, `limit`) and context is publish context *[default: return true]*
- `<allow>`: optional function return true for allow insert new message or false to deny, this function receive as arguments (`message`, `roomId`, `username`, `avatar`, `name`) and context is methods context *[default: return true]*
- `<custom>`: optional any custom value
- `<loadMore>`: text for load more button *[default: 'Load More']*
- `<placeholder>`: text for input placeholder *[default: 'Type message...']*
- `<button>`: text for button submit *[default: 'Send']*
- `<join>`: text for message Join *[default: 'joined the']*
- `<left>`: text for message left *[default: 'left']*
- `<room>`: text for message Room *[default: 'room']*
- `<height>`: css height for the message Room *[default: '300px']*
- `<inpuTemplate>`: a custom template for the input *[default: 'SimpleChatInput']*
- `<loadMoreTemplate>`:  a custom template for *'Load More'* section *[default: 'LoadMore']*


Note: this values can be a literal a helper or template data

Example:

```
{{>SimpleChatWindow roomId="free room" username=this.username limit=limit}}
    // roomIn is a literal
    // username is data template
    // limit is a helper
```

## Configure Globally 

```javascript
//somewhere in both (client and  server) 
import {SimpleChat} from 'meteor/cesarve:simple-chat/config'

SimpleChat.configure ({
    texts:{
        loadMore: 'Load More',
        placeholder: 'Type message ...',
        button: 'send',
        join: 'joined the',
        left: 'left',
        room: 'room at'

    },
    limit: 5,
    beep: true, 
    showViewed: true,
    showReceived: true,
    showJoined: true,
    publishChats: function(roomId, limi){ //server
       //here the context is the same for a Publications, that mean you have access to this.userId who are asking for subscribe.
       // for example
       return isLoggedAndHasAccessToSeeMessage(this.userId)
    },
    allow: function(message, roomId, username, avatar, name){
       //here the context is the same for a Methods, thats mean you hace access to this.userId also
       // for example
       return isLoggedAndHasAccessSendMessages(this.userId)
        return true
    },
    canPost: async function(userId, roomId){ //server, may be async
       // called before a new message is saved: return false to refuse it (Meteor.Error 'not-authorized')
       return userCanWriteIn(userId, roomId)
    },
    canRead: async function(userId, roomId){ //server, may be async
       // false: no messages of the room are published, and join, messageReceived and
       // messageViewed are refused (Meteor.Error 'not-authorized')
       return userCanReadIn(userId, roomId)
    },
    requireLogin: false, //server: true = joining, posting, receipts and views need a logged-in user
    usernameFromUser: false, //server: true = usernames come from Meteor.users, not from the client
    nameFromUser: null, //server: function(user) returning the display name, instead of the client's
    avatarFromUser: null, //server: function(user) returning the avatar URL, instead of the client's
    // On the server, onNewMessage, onReceiveMessage, onJoin and onLeft may be async functions
    // (they are awaited: return the Promise, e.g. `return Meteor.callAsync(...)`; on Meteor 3
    // Meteor.call doesn't wait on the server)
    onNewMessage:function(msg){  //both
    },
    onReceiveMessage:function(id, message, room){ //server
        
    },
    onJoin:function(roomId, username, name,date){  //server
    },
    onLeft:function(roomId, username, name,date) { //server
    },
    height: '300px', // Configure the height of the chat
    inputTemplate: 'SimpleChatInput', // In case you want to overwrite the template
    loadMoreTemplate: 'LoadMore', // In case you want to overwrite the template
})

})
```

These options can be overwritten individually on: 

```
{{>SimpleChatWindow roomId=<roomId> username=<username> avatar=<avatar> limit=<limit> showViewed=true  showJoined= true publishChats=publishChats allow=allow}}
```

## How to secure the chat

You have to control the access where you insert the template, and you can control the access to data with these 2 options:

```
publishChats: function(roomId, limi){ //server
   //here the context is the same for a publication, that means you have access to this.userId who are asking for subscribe.
   // for example
   return isLoggedAndHasAccessToSeeMessage(this.userId)
},
allow: function(message, roomId, username, avatar, name){
   //here the context is the same for a Method, that means you hace access to this.userId also
   // for example
   return isLoggedAndHasAccessSendMessages(this.userId)
    return true
},
```

`allow` is called synchronously: it must return a boolean, not a Promise (an async function
returns a Promise, which counts as `true`). Since 0.6.3 `publishChats` is awaited, so it may be
async (before, a Promise counted as `true` and every room was published).

Checks that need the database (on Meteor 3 the server only has `findOneAsync` and the like) go in
these server options, which are off unless configured:

```
canPost: async function(userId, roomId){ //server, may be async; the context is the method's
   // called before the message is saved: false refuses it with Meteor.Error('not-authorized'),
   // and nothing is stored
   return await userCanWriteIn(userId, roomId)
},
canRead: async function(userId, roomId){ //server, may be async; the context is the publication's
   // or the method's. false: the simpleChats subscription of the room is empty, and join,
   // messageReceived and messageViewed throw Meteor.Error('not-authorized') (nothing recorded).
   // Anonymous users have userId null. canPost is checked separately: give both.
   return await userCanReadIn(userId, roomId)
},
requireLogin: true,       // join, messageReceived, messageViewed and newMessage need a logged-in user
usernameFromUser: true,   // the username of messages, joins, receipts and views is the logged-in
                          // user's (Meteor.users), whatever the client sends; implies requireLogin
nameFromUser: function(user){ // the display name of messages and joins; user is the Meteor.users
   return user.profile && user.profile.name || user.username   // document (username, profile);
},                                                             // may be async; implies requireLogin
avatarFromUser: function(user){ // the avatar URL of messages and joins; user is the Meteor.users
   return avatarUrlFor(user.emails[0].address)   // document (username, profile, emails);
},                                               // may be async; implies requireLogin
```

A message's `userId` (the server's `this.userId`) and `date` (the server's time) never come from the client.

## Tests

Server tests of the access options (`canRead`, `publishChats`, `canPost`, `requireLogin`), in `tests/server.js`.
From the folder of a standalone clone of this package, **not** from a copy inside an app's `packages/` folder
(there, `meteor test-packages` replaces folders of the app's npm packages, such as `node_modules/jquery/dist`,
with links into its temporary test app, which break when it ends; `meteor npm ci` in the app repairs them):

```
TEST_CLIENT=0 meteor test-packages --once --driver-package meteortesting:mocha ./
```

## Changelog

### 0.6.3

- New server option `canRead(userId, roomId)`, may be async: who can receive a room's messages
  (the `simpleChats` publication), join it and mark its messages as received or viewed
  (`SimpleChat.join`, `SimpleChat.messageReceived`, `SimpleChat.messageViewed` throw
  `Meteor.Error('not-authorized')`). Off by default.
- The `simpleChats` publication is async and awaits `publishChats`: an async `publishChats`
  that returns false now publishes nothing (before, its Promise counted as `true`).
- Server tests (`tests/server.js`, `meteor test-packages`).

### 0.6.2

- New server option `avatarFromUser(user)`: the avatar URL of messages and joins is built on the server
  from the logged-in user's document, instead of the one sent by the client. Off by default.

### 0.6.1

- New server option `nameFromUser(user)`: the display name of messages and joins is built on the server
  from the logged-in user's document, instead of the one sent by the client. Off by default.

### 0.6.0

- New server options, all off by default (the chat works as before unless they are set):
  `canPost(userId, roomId)`, an async check called before a new message is saved;
  `requireLogin`, so that joining, posting, receipts and views need a logged-in user;
  `usernameFromUser`, so that usernames come from `Meteor.users` instead of the client.
- `accounts-base` is a weak dependency (for `usernameFromUser`).

### 0.5.0

- Works on Meteor 2.8+ and Meteor 3: the server uses the async collection methods
  (`findOneAsync`, `insertAsync`, `updateAsync`, `upsertAsync`).
- On the server, the `onNewMessage`, `onReceiveMessage`, `onJoin` and `onLeft` hooks may be async functions.
  They are awaited, so a hook must return its Promise (for example `return Meteor.callAsync(...)`):
  on Meteor 3, `Meteor.call` on the server returns a Promise and doesn't wait.
- No longer relies on the global `_` (underscore).
- `moment` updated to 2.31.0.
- Removed the 800 ms delays left in development mode; errors are thrown with `new Meteor.Error`.
- The chat icon font loads on every page: the CSS is added with `api.addFiles` instead of imported from JS
  (in an injected `<style>` the font URLs resolved against the page's path, e.g. `/projects/packages/...`).

# Styling

Chat html was taken from [https://almsaeedstudio.com/themes/AdminLTE/documentation/index.html]() with direct chat widget.

Icons: 
[http://simpleschat.herokuapp.com/icons.html](http://simpleschat.meteor.com/icons.html)

# Specials 

To [Jetbrains.com](Jetbrains.com) for give us a free licences of their amazing softwares

# Contributing 

1. Please help me with my english
2. Open an issue
3. Pull request are very welcome:
	1. Fork the repo
	2. Make changes
	3. Commit
	4. make a pull request
