export const maxDialogueLines=12;
export const maxDialogueReplies=5;
export const dialogueDistance=2.15;

export function dialogueLine(object,nodeId){
  return object.dialogue?.lines.find(line=>line.id===nodeId);
}

export function replyAllowed(reply,items){
  const requirement=reply.requires;
  return !requirement || (items.get(requirement.item) ?? 0)>=requirement.amount;
}

export function dialoguePresentation(object,node,items){
  return {npc:object.id,node:node.id,title:object.dialogue.name,text:node.text,replies:node.replies.map(reply=>({
    id:reply.id,text:reply.text,locked:replyAllowed(reply,items)?null:
      'Requer '+reply.requires.amount+' × '+reply.requires.item
  }))};
}
