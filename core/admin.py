from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Case, Evidence, CriminalProfile

# Register your models here so they appear in the admin panel
admin.site.register(User, UserAdmin)
admin.site.register(Case)
admin.site.register(Evidence)
admin.site.register(CriminalProfile)