// Blog posts: share buttons + a Google Analytics `share` event.
// Facebook, X, and email are plain links and work without this file.
(function(){
  var share = document.querySelector('.share');
  if(!share) return;

  var url = share.dataset.shareUrl;
  var title = share.dataset.shareTitle;
  var nativeBtn = share.querySelector('[data-share="native"]');
  var copyBtn = share.querySelector('[data-share="copy_link"]');
  var status = share.querySelector('.share-status');

  function track(method){
    if(typeof window.gtag !== 'function') return;
    window.gtag('event', 'share', {method: method, content_type: 'article', item_id: share.dataset.shareId});
  }

  share.querySelectorAll('a[data-share]').forEach(function(link){
    link.addEventListener('click', function(){ track(link.dataset.share); });
  });

  // The device's own share sheet: Messages, WhatsApp, Instagram, and so on.
  if(navigator.share){
    nativeBtn.hidden = false;
    nativeBtn.addEventListener('click', function(){
      navigator.share({title: title, url: url})
        .then(function(){ track('native'); })
        .catch(function(){}); // The reader closed the share sheet.
    });
  }

  if(navigator.clipboard){
    copyBtn.hidden = false;
    copyBtn.addEventListener('click', function(){
      navigator.clipboard.writeText(url).then(function(){
        status.textContent = 'Link copied.';
        track('copy_link');
      }, function(){
        status.textContent = "Couldn't copy the link. Copy it from the address bar instead.";
      });
    });
  }
})();
