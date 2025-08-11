function site_name(a) {
    return -1 !== a.indexOf("http://") && (a = a.substring(7, a.length)), -1 !== a.indexOf("https://") && (a = a.substring(8, a.length)), -1 !== a.indexOf("/") && (a = a.substring(0, a.indexOf("/"))), -1 !== a.indexOf("www.") && (a = a.substring(4, a.length)), a = a.substring(0, a.lastIndexOf(".")), a = a.substring(0, 1).toUpperCase() + a.substring(1, a.length), P = a.indexOf("."), a = a.substring(0, P) + " " + a.substring(P + 1, P + 2).toUpperCase() + a.substring(P + 2, a.length)
}

function formatTitle(a, b) {
    return void 0 === a ? "" : (a.length > b && (a = a.substring(0, b - 1) + "..."), " " === a.charAt(0) && (a = a.substring(1)), a)
}

var BookmarksModule = {
    $elem: null,
    _groupBackID: 0,
    _mouseDownOnBookmark: !1,
    _mouseMoveOnDocument: !1,
    construct: function (a) {
        this.$elem = a;
        this._build();
    },
    _build: function () {
        var a = this;
        chrome.bookmarks.getTree(function (b) {
            var c = b[0].children[0].children,
                d = b[0].children[1].children,
                e = !1,
                f = 0,
                g = 0,
                h = 30;
            for (f = 0; f < c.length; f++)
                if (void 0 === c[f].url)
                    for (a.$elem.append('<div class="cont" id="' + f + '"><div class="group-header"><div class="group_title">' + formatTitle(c[f].title, 23) + '</div></div><ul><div class="indicator"></div></ul></div>'), g = 0; g < c[f].children.length; g++) a._addBookmarkInContainer(c[f].children[g], "#" + f, "old");
                else e || (a._createLinksAloneContainer(), e = !0), a._addBookmarkInContainer(c[f], "#LinksAlone", "old");
            for (d.length > 0 && a._createOtherBookmarksContainer(), f = 0; f < d.length; f++) a._addBookmarkInContainer(d[f], "#OtherBookmarks", "old");
            $("[data-link-type=folder]").unbind("click"), $("[data-link-type=folder]").click(function () {
                if (1 === event.which) {
                    var b = $(this).attr("class");
                    a.updateContainerContent($(this).parent().parent().parent(), b, "leftToRight")
                }
            });
            for (var i = Math.floor(screen.width / 202); i > 0; i--) {
                var j = (screen.width - 202 * i) / (i - 1);
                if (j > 30) break;
                if (j > 20) {
                    h = j;
                    break
                }
            }
            a.applyMasonry(h), a.$elem.on("mouseenter", ".cont li", function () {
                a._mouseDownOnBookmark || a._mouseMoveOnDocument || $(this).parents("ul").children(".indicator").stop().animate({
                    top: $(this).position().top
                }, 200)
            });
        })
    },
    updateContainerContent: function (a, b, c) {
        var d = this,
            e = !0,
            f = $(a).height(),
            g = $("ul:first", a).height(),
            h = $("ul:first .indicator", a).css("top");
        $(a).append('<ul class="new"><div class="indicator" style="top: ' + h + '; "></div></ul>'), chrome.bookmarks.getChildren(b + "", function (h) {
            var i = -200,
                j = 0,
                k = 600,
                l = "easeInOutCubic";
            for (j = 0; j < h.length; j++) d._addBookmarkInContainer(h[j], a, "new");
            $("ul.new", a).css("position", "absolute"), "leftToRight" === c ? $("ul.new", a).css("left", 200) : "rightToLeft" === c && ($("ul.new", a).css("left", -200), i = 200), $("ul.new", a).css("top", 30).animate({
                left: 0
            }, k, l), $("ul:first", a).animate({
                left: i
            }, k, l, function () {
                e = !1, $("ul:first", a).remove(), $(".group_back", a).remove(), chrome.bookmarks.get(b + "", function (b) {
                    $(".group_title", a).html(formatTitle(b[0].title, 23)), "1" !== b[0].parentId && "2" !== b[0].id && ($(a).append('<button class="group_back ' + d._groupBackID + '"><span class="hover"></span></button>'), $(".group_back." + d._groupBackID).click(function () {
                        e || 1 !== event.which || (d.updateContainerContent(a, b[0].parentId, "rightToLeft"), e = !0)
                    }), d._groupBackID++, $(".group_back", a).hover(function () {
                        $("span.hover", this).stop().fadeTo(200, 1)
                    }, function () {
                        $("span.hover", this).stop().fadeTo(200, 0)
                    }))
                })
            });
            var m = $(a).offset().left,
                n = $(a).offset().top,
                o = $(a).attr("id"),
                p = $("ul.new", a).height(),
                q = f - (g - p),
                r = f - q;
            $(a).animate({
                height: q
            }, k, l), $(".cont").each(function () {
                m === $(this).offset().left && n < $(this).offset().top && o !== $(this).attr("id") && $(this).animate({
                    top: parseInt($(this).css("top").substring(0, $(this).css("top").length - 2)) - r
                }, k, l)
            }), $("ul.new", a).removeClass("new"), $("[data-link-type=folder]").unbind("click"), $("[data-link-type=folder]").click(function () {
                if (1 === event.which) {
                    var a = $(this).attr("class");
                    d.updateContainerContent($(this).parent().parent().parent(), a, "leftToRight")
                }
            })
        })
    },
    _addBookmarkInContainer: function (a, b, c) {
        var d = "";
        if (void 0 !== a.url) {
            var e = "";
            e = a.title.length < 1 ? formatTitle(site_name(a.url), 27) : formatTitle(a.title, 27), d = '<li data-bookmark-id="' + a.id + '" data-bookmark-index="' + a.index + '"><a href="' + a.url + '" target="' + localStorage.target + '" data-link-type="link">' + this.getFavicon(a.url) + e + "</a></li>"
        } else d = '<li><a class="' + a.id + '" data-link-type="folder">' + this.getFavicon(a.url) + "<b>" + formatTitle(a.title, 20) + '</b></a><div class="bm-arrow-r"></div></li>';
        "old" === c ? $("ul", b).append(d) : "new" === c && $("ul.new", b).append(d)
    },
    _createLinksAloneContainer: function () {
        this.$elem.append('<div class="cont" id="LinksAlone"><div class="group-header"><div class="group_title">Barre de favoris</div></div><ul><div class="indicator"></div></ul></div>')
    },
    _createOtherBookmarksContainer: function () {
        this.$elem.append('<div class="cont" id="OtherBookmarks"><div class="group-header"><div class="group_title">Autres favoris</div></div><ul><div class="indicator"></div></ul></div>')
    },
    applyMasonry: function (a) {
        this.$elem.masonry({
            itemSelector: ".cont",
            isFitWidth: !0,
            isAnimated: !0,
            gutter: a
        }), this.$elem.masonry("bindResize"), $(".indicator", this.$elem).each(function () {
            $(this).css("top", $(this).parents(".cont").children("ul").position().top + 16)
        })
    },
    getFavicon: function (a) {
        if (!a) {
            return '<img class="favicon" src="img/blue_folder.png" />';
        }
        let host = getMainDomain(a);
        let s2Url = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=16`;
        return `<img class="favicon" src="${s2Url}" />`;
    }
};

function getMainDomain(url) {
    const host = new URL(url).host;
    const parts = host.split('.');
    if (parts.length >= 2) {
        return parts.slice(-2).join('.');
    }
    return host;
}

$(document).ready(function () {
    BookmarksModule.construct($("#bookmarks-module"));
});