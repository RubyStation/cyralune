/* eslint-disable func-names */
/* eslint-disable no-var */
/** Report a genuine loading failure, without changing the SDK or access checks. */
function reportLoadFailure(path)
{
    var message = document.getElementById('message');
    var text = 'Subway Surfers could not load ' + path + '. Check that the permitted game build is complete, then try again.';
    if (message) {
        message.textContent = text;
        message.setAttribute('role', 'alert');
        message.style.fontSize = '14px';
        message.style.top = '12px';
        message.style.padding = '12px';
        message.style.boxSizing = 'border-box';
    }
    if (window.parent !== window) window.parent.postMessage({type:'cryalune-game-status',game:'subwaysurfers',status:'error',text:text},location.origin);
}

/** Load a script in dependency order and surface errors. */
function loadScript(path, onComplete)
{
    var script = document.createElement('script');
    script.async = false;
    script.onload = function () { if (onComplete) onComplete(); };
    script.onerror = function () { reportLoadFailure(path); };
    script.src = path;
    document.head.appendChild(script);
}

/** Start up Poki SDK */
function initPokiSDK(onComplete)
{
    var PokiSDK = window.PokiSDK;

    // No PokiSDK available, move on.
    if (!PokiSDK) return onComplete();

    // Promise callback, should be dispatched either way
    function onInitComplete(adBlockerOn)
    {
        PokiSDK.adBlockerOn = adBlockerOn;
        PokiSDK.gameLoadingStart();
        if (onComplete) onComplete();
    }

    // Init the SDK and notify about loading start
    return PokiSDK.init()
        .then(function ()
        {
            onInitComplete(false);
        })
        .catch(function ()
        {
            onInitComplete(true);
        });
}

/** Init app */
function initApp()
{
    // Set SDK debug mode
    if (window.PokiSDK && window.GAME_CONFIG && window.GAME_CONFIG.pokiSdkDebug !== undefined)
    {
        window.PokiSDK.setDebug(window.GAME_CONFIG.pokiSdkDebug);
    }

    loadScript('./js/dependencies.bundle.js', function () {
        loadScript(window.MAIN ? window.MAIN : './js/index.js');
    });
}

/** Prevent arrows and space from scrolling browser */
function preventDefaultKeyboardEvents()
{
    const keys = [
        ' ',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
    ];

    function onKey(e)
    {
        if (keys.indexOf(e.key) < 0) return;
        e.preventDefault();
    }

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
}

function registerServiceWorker(onComplete)
{
    if (navigator.serviceWorker && !window.NOSW)
    {
        console.log('Service worker available');
        navigator.serviceWorker.register('./sw.js', { scope: './' })
            .then(function ()
            {
                console.log('Service worker registered');
                if (onComplete) onComplete();
            })
            .catch(function (error)
            {
                // eslint-disable-next-line prefer-template
                console.log('Service worker registration failed - ' + error);
                if (onComplete) onComplete();
            });
    }
    else if (onComplete)
    {
        onComplete();
    }
}

/** Prevent default keyboard events */
preventDefaultKeyboardEvents();

/** Register service worker if available */
registerServiceWorker(function ()
{
    initPokiSDK(function ()
    {
        initApp();
    });
});

