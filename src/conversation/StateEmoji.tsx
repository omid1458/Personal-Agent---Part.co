export function StateEmoji({symbol}:{symbol?:'🔖'|'📝'}){
  if(symbol)return <span className="empty-emoji" aria-hidden>{symbol}</span>
  return <span className="wink-emoji" aria-hidden>
    <i className="wink-eye"/><i className="wink-eye blinking"/><i className="wink-smile"/>
  </span>
}
